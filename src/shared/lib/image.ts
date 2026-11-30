/**
 * 업로드 전에 휴대폰 사진을 줄인다 (긴 변 maxSide, JPEG).
 * <img> 로 디코딩하면 브라우저가 EXIF 회전을 적용해 주므로 세로 사진도 그대로 나온다.
 * 디코딩할 수 없는 형식(일부 브라우저의 HEIC 등)은 원본을 그대로 돌려준다.
 */
export async function compressImage(file: File, maxSide = 2048, quality = 0.85): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
    const w = Math.round(img.naturalWidth * scale)
    const h = Math.round(img.naturalHeight * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(img, 0, 0, w, h)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    // 이미 작은 사진은 원본이 더 작을 수 있음
    return blob && blob.size < file.size ? blob : file
  } catch {
    return file
  } finally {
    URL.revokeObjectURL(url)
  }
}
