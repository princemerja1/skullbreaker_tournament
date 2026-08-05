"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";

interface ColorPickerInputProps {
  id: string;
  name: string;
  defaultValue: string;
  label: string;
}

export function ColorPickerInput({ id, name, defaultValue, label }: ColorPickerInputProps) {
  const [color, setColor] = useState(defaultValue);

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-xs font-bold uppercase tracking-wider text-zinc-300 block">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="h-9 w-9 rounded bg-transparent border-0 cursor-pointer"
        />
        <Input
          id={id}
          name={name}
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="bg-zinc-950 border-zinc-800 text-white font-mono text-sm uppercase"
        />
      </div>
    </div>
  );
}
