import type { BaseApiResponse, Pagination } from "../shared"
import type { FailedImage, Image } from "./index"

export interface GetImageResponse extends BaseApiResponse<{
    image: Image
}> {}

export interface GetImagesResponse extends BaseApiResponse<{
    images: Image[],
    pagination: Pagination
}> {}

export interface UpdateImageResponse extends BaseApiResponse<{
    image: Image
}> {}

export interface PostImagesResponse extends BaseApiResponse<{
    uploadedImages: Image[],
    failedImages: FailedImage[]
}> {}