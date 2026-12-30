import { describe, expect, it } from "vitest"
import { cn } from "./utils"

describe("cn", () => {
  it("合并类名并以后者覆盖 tailwind 冲突类", () => {
    expect(cn("p-2", "p-4")).toBe("p-4")
    const hide = false
    expect(cn("text-red-500", hide && "hidden", "text-blue-500")).toBe("text-blue-500")
  })
})
