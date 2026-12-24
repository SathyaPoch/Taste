import { cropService, type Crop } from './crops'

/** Backwards-compatible product naming for screens that still use the old term. */
export type Product = Crop
export const productService = cropService
