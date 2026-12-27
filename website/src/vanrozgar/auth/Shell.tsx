import {ReactNode} from 'react';
import {useApp} from '../store';
import Logo from '../Logo';
import LangSelect from '../LangSelect';
import './auth.css';

/* The frame around every log in and sign up form. It is the form and nothing else:
   the name at the top, the boxes to fill in, and the two links at the foot. */
export default function Shell({children}:{children:ReactNode}){
  const a=useApp();
  return <div className="au">
    <div className="swt">
      <a className="logo" href="#/"><Logo size={30}/></a>
      <span className="sp"></span>
      <button type="button" onClick={a.toggleTheme}>{a.t('Switch theme')}</button>
      <LangSelect/>
    </div>
    <div className="lg">
      <div className="r">{children}
        <div className="foot"><span>{a.t('Need help? Contact the VanRozgar team')}</span><span><a className="lk" href="#/support/policies/terms" target="_blank" rel="noopener">{a.t('Terms of use')}</a> · <a className="lk" href="#/support/policies/privacy" target="_blank" rel="noopener">{a.t('Privacy policy')}</a></span></div></div>
    </div>
  </div>;
}
