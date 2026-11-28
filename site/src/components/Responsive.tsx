import { ComponentType, useRef } from "react";
import { useDimensions } from "../hook/use-dimensions";
export function responsive<P extends { width: number; height: number }>(C: ComponentType<P>, height = 380) {
  return (props: Omit<P, "width" | "height">) => {
    const ref = useRef<HTMLDivElement>(null);
    const { width, height: h } = useDimensions(ref);
    return (<div ref={ref} style={{ width: "100%", height }}>{width > 0 && h > 0 && <C {...(props as P)} width={width} height={h} />}</div>);
  };
}
