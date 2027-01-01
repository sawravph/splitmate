import { create } from 'zustand';
/** Whether the hidden demo panel is open. */
export const useDemo = create(() => ({ open: false }));
export const openDemo = () => useDemo.setState({ open: true });
export const closeDemo = () => useDemo.setState({ open: false });
