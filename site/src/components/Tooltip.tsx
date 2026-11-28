export const Tip = ({ x, y, children }: { x: number; y: number; children: React.ReactNode }) => (
  <div className="tip" role="status" style={{ left: x, top: y }}>{children}</div>
);
