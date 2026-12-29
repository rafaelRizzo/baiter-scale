import { describe, expect, it } from "vitest"
import { AVATAR_MAX_BYTES, avatarError } from "./avatar"

describe("avatar", () => {
    it("aceita jpg e png até 10 MB", () => {
        expect(avatarError({ type: "image/jpeg", size: AVATAR_MAX_BYTES })).toBeNull()
        expect(avatarError({ type: "image/png", size: 1 })).toBeNull()
        expect(avatarError({ type: "image/gif", size: 1 })).toBe("Use uma imagem JPG ou PNG")
        expect(avatarError({ type: "image/png", size: AVATAR_MAX_BYTES + 1 })).toBe("A imagem passa de 10 MB")
    })
})
