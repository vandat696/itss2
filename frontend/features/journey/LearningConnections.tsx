"use client";

import { useEffect, useRef, useState } from "react";

type Connection = { from: string; to: string };

export function LearningConnections({ links }: { links: Connection[] }) {
  const svg = useRef<SVGSVGElement>(null);
  const [paths, setPaths] = useState<(Connection & { line: string })[]>([]);

  useEffect(() => {
    const layer = svg.current;
    const diagram = layer?.parentElement;
    if (!layer || !diagram) return;

    const stops = new Map(Array.from(diagram.querySelectorAll<HTMLElement>("[data-experience-node] > .lesson-stop"), stop => [
      stop.parentElement?.dataset.experienceNode, stop,
    ]));
    const edges = links.flatMap(link => {
      const branch = stops.get(link.from);
      const start = branch?.querySelector(".level-token");
      const end = stops.get(link.to)?.querySelector(".level-token");
      return branch && start && end ? [{ ...link, branch, start, end }] : [];
    });

    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const bounds = layer.getBoundingClientRect();
        setPaths(edges.map(({ from, to, branch, start, end }) => {
          const origin = start.getBoundingClientRect();
          const destination = end.getBoundingClientRect();
          const branchRect = branch.getBoundingClientRect();
          const startX = origin.left + origin.width / 2;
          const startY = origin.top + origin.height / 2;
          const endY = destination.top + destination.height / 2;
          const endsOnLeft = destination.left < origin.left;
          const endX = endsOnLeft ? destination.right : destination.left;
          let line: string;
          if (endY < branchRect.top - 12) {
            line = `M ${startX - bounds.left} ${branchRect.top - bounds.top - 4} V ${endY - bounds.top} H ${endX - bounds.left}`;
          } else if (endY > branchRect.bottom + 12) {
            line = `M ${startX - bounds.left} ${branchRect.bottom - bounds.top + 4} V ${endY - bounds.top} H ${endX - bounds.left}`;
          } else {
            const startEdge = endsOnLeft ? origin.left : origin.right;
            const elbowX = (startEdge + endX) / 2 - bounds.left;
            line = `M ${startEdge - bounds.left} ${startY - bounds.top} H ${elbowX} V ${endY - bounds.top} H ${endX - bounds.left}`;
          }
          return { from, to, line };
        }));
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(diagram);
    for (const stop of stops.values()) observer.observe(stop);
    measure();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [links]);

  return <svg ref={svg} className="learning-connections" aria-hidden="true">
    {paths.map(({ from, to, line }) => <path key={from} data-from={from} data-to={to} d={line} />)}
  </svg>;
}
