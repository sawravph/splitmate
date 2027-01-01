import { joinGroup, markInvited } from '../store/actions';
import { FRIENDS } from '../store/seed';
import { useApp } from '../store/store';
import { say } from '../store/toast';
import { person, findGroup } from '../store/view';
import { memberIds } from '../domain/ledger';

/**
 * There is no server, so no real friend can open your link. After you share it for a new group,
 * Nikhil and Meera join by themselves. Farhan waits until the demo panel lets him in.
 */
export function shareWithFriends(group: string) {
  const { session, worlds, demo } = useApp.getState(), w = session && worlds[session], g = w ? findGroup(w, group) : undefined;
  if (!w || !g || memberIds(g).length > 1 || g.invited.length) return;
  markInvited(group, ['nikhil', 'meera', 'farhan']);
  if (demo.friendsJoin) ['nikhil', 'meera'].forEach((p, i) => setTimeout(() => {
    const s = useApp.getState(), now = s.session && s.worlds[s.session], at = now ? findGroup(now, group) : undefined;
    if (s.session !== session || !now || !at?.invited.includes(p)) return;
    joinGroup(group, p);
    say(`${person(now, p).name} joined ${at.name}.`);
  }, 5000 + i * 3500));
}
export const ANYONE = FRIENDS.map((f) => f.id);
