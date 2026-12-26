import type { Iris } from "@priemskiyyy/iris";
import { createContext } from "react";
import type { RegisteredSchema } from "src/types/RegisteredSchema";

export const IrisContext = createContext<Iris<RegisteredSchema> | null>(null);
