"use client";

import { createContext, useContext } from "react";
import type { Tool } from "@/lib/tools";

export const ToolContext = createContext<Tool | null>(null);
export const useCurrentTool = () => useContext(ToolContext);
