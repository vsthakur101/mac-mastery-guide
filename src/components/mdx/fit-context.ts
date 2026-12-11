"use client";

import { createContext } from "react";

// Set by the book reader for an example too tall for its page, so that it
// takes up less room. Everywhere else it stays false.
export const FitContext = createContext(false);
