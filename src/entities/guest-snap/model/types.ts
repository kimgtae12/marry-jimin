export type NewGuestSnap = {
  name: string
  /** 숫자만 (예: 01012345678) */
  phone: string
  files: File[]
}

export type UploadProgress = { done: number; total: number }

export type UploadResult = { uploaded: number; failed: number }
