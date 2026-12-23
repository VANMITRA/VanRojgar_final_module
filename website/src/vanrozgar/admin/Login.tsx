/* #/admin/login — the team used to have its own login page. It does not any more:
   the admin logs in on the same page as everyone else, with the email and password kept in
   server/.env. This only forwards, so no admin login lives anywhere on the site. */
import {useEffect} from 'react';
import {Loading} from './ui';

export default function AdminLogin(){
  useEffect(()=>{location.replace('#/login')},[]);
  return <Loading what="Taking you to the login"/>;
}
