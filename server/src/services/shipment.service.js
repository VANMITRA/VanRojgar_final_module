import { Order } from '../models/Order.js';
import { Message } from '../models/Message.js';
import { AppError, ErrorCodes } from '../core/errors.js';
import { config } from '../core/config.js';
import { logger } from '../core/logger.js';
import { OrderService } from './order.service.js';

// Both couriers are read through 17TRACK (free: 200 tracking numbers once per account), so no courier contract is needed.
// Carrier numbers are from 17TRACK's apicarrier.all.json. Speed Post is part of India Post.
export const COURIERS = {
  dtdc: { name: 'DTDC', code: 100069, website: 'https://www.dtdc.in' },
  speed_post: { name: 'India Post Speed Post', code: 9021, website: 'https://www.indiapost.gov.in' }
};

const API = 'https://api.17track.net/track/v2.4';
const ALREADY_REGISTERED = -18019901;
// ponytail: refreshed only when someone opens the tracking page, at most every 15 min.
// Add 17TRACK webhooks if buyers must be notified without opening the page.
const FRESH_MS = 15 * 60 * 1000;

async function call(path, number, carrier) {
  const res = await fetch(`${API}/${path}`, {
    method: 'POST',
    headers: { '17token': config.TRACK17_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify([{ number, carrier }]),
    signal: AbortSignal.timeout(10000)
  });
  const body = await res.json();
  if (body.code !== 0) throw new Error(`${path}: HTTP ${res.status}, code ${body.code}`);
  return { item: body.data?.accepted?.[0], error: body.data?.rejected?.[0]?.error };
}

async function fetchTracking({ courier, trackingNumber, registeredAt }) {
  const { code } = COURIERS[courier];
  if (!registeredAt) {
    const { error } = await call('register', trackingNumber, code);
    if (error && error.code !== ALREADY_REGISTERED) throw new Error(`register: ${error.code} ${error.message}`);
  }
  const { item, error } = await call('gettrackinfo', trackingNumber, code);
  if (!item) throw new Error(`gettrackinfo: ${error?.code} ${error?.message}`);
  const info = item.track_info;
  return {
    status: info?.latest_status?.status || 'pending',
    events: (info?.tracking?.providers || [])
      .flatMap((p) => p.events || [])
      .map((e) => ({ at: new Date(e.time_iso || e.time_utc), text: e.description, location: e.location }))
      .filter((e) => !Number.isNaN(e.at.getTime()))
      .sort((a, b) => b.at - a.at)
  };
}

export class ShipmentService {
  /** The seller has handed the parcel to the courier. Calling it again corrects a wrong number. */
  static async dispatch(id, user, { courier, trackingNumber }) {
    const order = await Order.findById(id);
    if (!order) throw new AppError(ErrorCodes.NOT_FOUND, 'Order not found', 404);
    if (order.sellerId.toString() !== user._id.toString()) {
      throw new AppError(ErrorCodes.FORBIDDEN, 'Only the seller can dispatch this order', 403);
    }
    const correcting = Boolean(order.shipment?.trackingNumber);
    if (order.deliveryId || !(order.orderStatus === 'approved' || (correcting && order.orderStatus === 'on_the_way'))) {
      throw new AppError(ErrorCodes.CONFLICT, `Cannot dispatch this order (status '${order.orderStatus}')`, 409);
    }

    const paidFor = order.shipping?.courier;
    if (paidFor && paidFor !== courier) {
      throw new AppError(ErrorCodes.CONFLICT, `The buyer paid for ${COURIERS[paidFor].name}: send it with that courier`, 409);
    }

    order.shipment = { courier, trackingNumber, status: 'pending', events: [] };
    order.orderStatus = 'on_the_way';
    order.timeline.push({ status: 'on_the_way', actorId: user._id, note: `Sent by ${COURIERS[courier].name}, tracking number ${trackingNumber}` });
    await order.save();

    await Message.create({
      recipientId: order.buyerId,
      actorId: user._id,
      type: 'order_status_changed',
      orderId: order._id,
      title: { mr: 'माल पाठवला आहे!', en: 'Order Shipped!' },
      body: {
        mr: `${COURIERS[courier].name} ट्रॅकिंग क्रमांक: ${trackingNumber}`,
        en: `${order.line.title.en} was sent by ${COURIERS[courier].name}. Tracking number: ${trackingNumber}`
      }
    });
    return order;
  }

  static async track(id, user) {
    const order = await OrderService.getOrderById(id, user); // checks the caller is buyer, seller or team
    const shipment = order.shipment;
    if (!shipment?.trackingNumber) throw new AppError(ErrorCodes.NOT_FOUND, 'This order has not been shipped yet', 404);

    let live = Boolean(config.TRACK17_API_KEY);
    const stale = !shipment.checkedAt || Date.now() - shipment.checkedAt > FRESH_MS;
    if (live && stale && shipment.status !== 'Delivered') {
      try {
        Object.assign(shipment, await fetchTracking(shipment), { checkedAt: new Date(), registeredAt: shipment.registeredAt || new Date() });
        if (shipment.status === 'Delivered' && order.orderStatus === 'on_the_way') {
          order.orderStatus = 'delivered';
          order.timeline.push({ status: 'delivered', note: `Delivered according to ${COURIERS[shipment.courier].name}` });
        }
        await order.save();
      } catch (err) {
        logger.warn({ err: err.message, orderId: id }, 'Courier tracking failed; showing the last saved status');
        live = false;
      }
    }

    const { name, website } = COURIERS[shipment.courier];
    return {
      courier: shipment.courier,
      courierName: name,
      courierWebsite: website,
      trackingNumber: shipment.trackingNumber,
      status: shipment.status,
      events: shipment.events,
      checkedAt: shipment.checkedAt || null,
      live, // false = no API key, or the tracking service did not answer
      orderStatus: order.orderStatus
    };
  }
}
