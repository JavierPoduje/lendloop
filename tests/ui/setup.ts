import { afterEach, beforeEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { resetConvex } from "./convexMock";

beforeEach(() => resetConvex());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
