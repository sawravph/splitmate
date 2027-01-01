import { useCallback, useEffect, type MouseEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, type NavigateOptions } from 'react-router-dom';
import { Icon } from './Icon';

/** Remembers which screen opened which, so Back returns to the right place, also after a refresh. */
const KEY = 'splitmate:trail';
interface Trail { origins: Record<string, string>; paths: string[] }
const read = (): Trail => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? '') as Trail; } catch { return { origins: {}, paths: [] }; } };
const write = (t: Trail) => { try { sessionStorage.setItem(KEY, JSON.stringify(t)); } catch { /* Back then uses the default. */ } };
const index = () => (window.history.state as { idx?: number } | null)?.idx ?? 0;
const bare = (path: string) => path.split('?')[0];

export function useTrail() {
  const at = useLocation();
  useEffect(() => { const t = read(); t.paths[index()] = at.pathname + at.search; t.paths.length = index() + 1; write(t); }, [at]);
}
const remember = (to: string, from: string) => { const t = read(); t.origins[bare(to)] = from; write(t); };
/** The screen that opened this one, when it is one of the ways listed. */
export function useOrigin(ways: (string | RegExp)[], standard: string): string {
  const at = useLocation();
  const from = read().origins[at.pathname];
  return from && ways.some((w) => (typeof w === 'string' ? bare(from) === w : w.test(from))) ? from : standard;
}

export function useGo() {
  const nav = useNavigate(), at = useLocation();
  return useCallback((to: string, options?: NavigateOptions) => { remember(to, at.pathname + at.search); void nav(to, options); }, [nav, at]);
}
/** Goes back in the history when that is where the screen came from, so the phone's own back button agrees. */
export function useBack() {
  const nav = useNavigate();
  return useCallback((to: string) => { const t = read(); if (index() > 0 && t.paths[index() - 1] === to) void nav(-1); else void nav(to, { replace: true }); }, [nav]);
}

type AProps = { to: string; className?: string; children?: ReactNode; style?: React.CSSProperties; onClick?: () => void; replace?: boolean; 'aria-label'?: string; 'aria-current'?: 'page' | 'true' };
export function A({ to, onClick, ...rest }: AProps) {
  const at = useLocation();
  return <Link {...rest} to={to} onClick={() => { onClick?.(); remember(to, at.pathname + at.search); }} />;
}
/** A link that returns, instead of opening something new. */
export function BackLink({ to, onClick, ...rest }: AProps) {
  const back = useBack();
  return <Link {...rest} to={to} onClick={(e: MouseEvent) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); onClick?.(); back(to); }} />;
}
export const Back = ({ to, photo, label = 'Back' }: { to: string; photo?: boolean; label?: string }) => <BackLink to={to} aria-label={label} className={photo ? 'back onphoto' : 'back'}><Icon name="back" size={22} /></BackLink>;
