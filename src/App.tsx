import { useEffect, type ReactNode } from 'react';
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useTrail } from './components/nav';
import { DemoPanel } from './demo/DemoPanel';
import { openDemo } from './demo/demoStore';
import { AddDone, AddExpense, Review, Split, WhoShares } from './screens/add';
import { ExpensePage } from './screens/expense';
import { Balances, GroupActivity, GroupHome, Left, Members } from './screens/group';
import { CreateGroup, EditGroup, Invite, Join, MyGroups } from './screens/groups';
import { Activity, AllExpenses, Chat, Dashboard, Messages, Notifications } from './screens/home';
import * as P from './screens/profile';
import * as S from './screens/settle';
import * as St from './screens/start';
import { remindOnce } from './store/actions';
import { setApp, useApp } from './store/store';

/** Screens inside the app need an account. */
function Inside() {
  const session = useApp((s) => s.session);
  useEffect(() => { if (session) remindOnce(); }, [session]);
  return session ? <Outlet /> : <Navigate to="/" replace />;
}
function Phone({ children }: { children: ReactNode }) {
  useTrail();
  const { pathname } = useLocation();
  // Half-filled forms last only while you are inside their steps.
  useEffect(() => {
    const s = useApp.getState();
    if (s.form && !/^\/add(\/(who|split|review))?$/.test(pathname)) setApp({ form: null });
    if (s.edit && !/^\/expense\/[^/]+\/(edit|who|split)$/.test(pathname)) setApp({ edit: null });
    if (s.pay && !/^\/(settle\/(record|confirm)|pay\/)/.test(pathname)) setApp({ pay: null });
  }, [pathname]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.shiftKey && e.key.toLowerCase() === 'd' && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target as HTMLElement).closest('input, textarea')) { e.preventDefault(); openDemo(); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  return <div className="stage"><div className="bezel"><div className="phone">{children}<DemoPanel /></div></div></div>;
}

export function App() {
  return (
    <HashRouter useTransitions={false}>
      <Phone>
        <Routes>
          <Route path="/" element={<St.Welcome />} /><Route path="/how" element={<St.How />} />
          <Route path="/signup" element={<St.SignUp />} /><Route path="/login" element={<St.LogIn />} />
          <Route path="/phone" element={<St.Phone />} /><Route path="/code" element={<St.Code />} />
          <Route path="/reset" element={<St.Reset />} /><Route path="/reset/sent" element={<St.ResetSent />} /><Route path="/reset/new" element={<St.NewPassword />} />
          <Route path="/profile-setup" element={<St.ProfileSetup />} /><Route path="/character" element={<St.Character />} />
          <Route path="/j/:code" element={<St.InviteLink />} /><Route path="/deleted" element={<P.Deleted />} />
          <Route element={<Inside />}>
            <Route path="/start" element={<St.Start />} /><Route path="/home" element={<Dashboard />} />
            <Route path="/groups" element={<MyGroups />} /><Route path="/groups/new" element={<CreateGroup />} /><Route path="/join" element={<Join />} /><Route path="/left" element={<Left />} />
            <Route path="/g/:id" element={<GroupHome />} /><Route path="/g/:id/balances" element={<Balances />} /><Route path="/g/:id/activity" element={<GroupActivity />} />
            <Route path="/g/:id/invite" element={<Invite />} /><Route path="/g/:id/members" element={<Members />} /><Route path="/g/:id/edit" element={<EditGroup />} />
            <Route path="/expenses" element={<AllExpenses />} /><Route path="/activity" element={<Activity />} /><Route path="/notifications" element={<Notifications />} />
            <Route path="/messages" element={<Messages />} /><Route path="/chat/:person" element={<Chat />} />
            <Route path="/add" element={<AddExpense />} /><Route path="/add/who" element={<WhoShares />} /><Route path="/add/split" element={<Split />} /><Route path="/add/review" element={<Review />} /><Route path="/add/done" element={<AddDone />} />
            <Route path="/expense/:id" element={<ExpensePage />} /><Route path="/expense/:id/edit" element={<AddExpense edit />} /><Route path="/expense/:id/who" element={<WhoShares edit />} /><Route path="/expense/:id/split" element={<Split edit />} />
            <Route path="/settle" element={<S.SettleUp />} /><Route path="/settle/confirm" element={<S.SettleUp confirm />} /><Route path="/settle/record" element={<S.Record />} /><Route path="/settle/done" element={<S.Recorded />} />
            <Route path="/pay/:person" element={<S.Pay />} /><Route path="/pay/:person/apps" element={<S.Pay sheet="apps" />} /><Route path="/pay/:person/qr" element={<S.PayQr />} /><Route path="/pay/:person/did" element={<S.Pay sheet="did" />} /><Route path="/pay/:person/record" element={<S.RecordMine />} /><Route path="/pay/:person/not-yet" element={<S.NotYet />} /><Route path="/pay/:person/saved" element={<S.Saved />} />
            <Route path="/arrived/:id" element={<S.DidItArrive />} /><Route path="/arrived/:id/:answer" element={<S.Answered />} /><Route path="/history" element={<S.History />} />
            <Route path="/profile" element={<P.Profile />} /><Route path="/profile/edit" element={<P.EditProfile />} /><Route path="/profile/character" element={<P.ChangeCharacter />} /><Route path="/profile/password" element={<P.ChangePassword />} /><Route path="/profile/upi" element={<P.UpiId />} />
            <Route path="/profile/notifications" element={<P.NotificationSettings />} /><Route path="/profile/how" element={<P.HowSplitting />} /><Route path="/profile/help" element={<P.Help />} /><Route path="/profile/delete" element={<P.DeleteAccount />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Phone>
    </HashRouter>
  );
}
