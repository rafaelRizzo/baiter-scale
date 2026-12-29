// Foto de perfil: confere o arquivo escolhido e reduz para um quadrado pequeno antes de enviar.
export const AVATAR_TYPES = ["image/jpeg", "image/png"]
export const AVATAR_MAX_BYTES = 10 * 1024 * 1024
const SIDE = 256

export const avatarError = (file: { type: string; size: number }) => {
    if (!AVATAR_TYPES.includes(file.type)) return "Use uma imagem JPG ou PNG"
    if (file.size > AVATAR_MAX_BYTES) return "A imagem passa de 10 MB"
    return null
}

// recorta o centro em quadrado; redesenhar também descarta os dados da câmera (inclusive a localização)
export const resizeAvatar = async (file: File) => {
    const image = await createImageBitmap(file)
    const side = Math.min(image.width, image.height)
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = SIDE
    canvas
        .getContext("2d")
        ?.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIDE, SIDE)
    image.close()
    return new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("imagem inválida"))), file.type, 0.9),
    )
}
