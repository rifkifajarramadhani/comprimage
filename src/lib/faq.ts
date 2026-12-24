import type { FaqEntry } from './seo.ts'

export type FaqCategory =
  | 'getting-started'
  | 'privacy'
  | 'compression'
  | 'formats'
  | 'resizing'
  | 'batch'

export interface CategorizedFaqEntry extends FaqEntry {
  category: FaqCategory
}

export const FAQ_CATEGORIES: Array<{ id: FaqCategory; label: string }> = [
  { id: 'getting-started', label: 'Getting started' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'compression', label: 'Compression' },
  { id: 'formats', label: 'Formats' },
  { id: 'resizing', label: 'Resizing' },
  { id: 'batch', label: 'Batch processing' },
]

export const FAQ: Array<CategorizedFaqEntry> = [
  {
    category: 'getting-started',
    question: 'What is Comprimage?',
    answer:
      'Comprimage is a browser-based image toolkit for compressing, resizing, upscaling, converting, and batch-processing images. It is free to use and does not require an account.',
  },
  {
    category: 'getting-started',
    question: 'How do I process an image?',
    answer:
      'Choose a tool, drop an image into the upload area, adjust the options, compare the result, and select Download image. The original stays available until you start a new image.',
  },
  {
    category: 'getting-started',
    question: 'Which files can I open?',
    answer:
      'JPG, PNG, WebP, AVIF, and GIF files are accepted as input. GIF input is read as a still image using its first frame.',
  },
  {
    category: 'privacy',
    question: 'Do my images leave my device?',
    answer:
      'No. Files are decoded, processed, compared, and encoded inside your browser. Comprimage has no upload endpoint and does not send your image data to a server.',
  },
  {
    category: 'privacy',
    question: 'Does Comprimage work offline?',
    answer:
      'After the application and its codec files have loaded, processing itself runs locally. The page still needs to load its assets before the first use.',
  },
  {
    category: 'privacy',
    question: 'What happens when I close the tab?',
    answer:
      'The in-memory images and results are discarded. Preferences such as your default format are stored locally on this device until you reset them.',
  },
  {
    category: 'compression',
    question: 'What quality setting should I use?',
    answer:
      'For photographs, 75–85 is a useful starting range. Use the preview to check the result because the best value depends on the source and the output format.',
  },
  {
    category: 'compression',
    question: 'How much smaller will my image get?',
    answer:
      'The saving depends on the original format, image content, and settings. Comprimage shows the exact output size and percentage change before you download anything.',
  },
  {
    category: 'compression',
    question: 'Can I compress without losing any quality?',
    answer:
      'Yes. Choose PNG or enable lossless output for WebP, AVIF, or JPEG XL. The result preserves the pixels, so the saving comes from more efficient storage.',
  },
  {
    category: 'formats',
    question: 'Which format should I choose?',
    answer:
      'WebP is a strong general-purpose choice. JPG works almost everywhere for photographs, PNG is suited to graphics and transparency, AVIF often produces the smallest files, and JPEG XL is useful when your workflow supports it.',
  },
  {
    category: 'formats',
    question: 'Is AVIF better than WebP?',
    answer:
      'AVIF often produces a smaller file at the same visual quality, while WebP encodes faster and has broad support. Pick based on whether file size or processing speed matters more for your use case.',
  },
  {
    category: 'formats',
    question: 'Can I convert a PNG to JPG and keep transparency?',
    answer:
      'No. JPG has no alpha channel, so transparent areas are flattened. Use WebP or AVIF when you need transparency with a smaller file.',
  },
  {
    category: 'resizing',
    question: 'How do I resize without stretching an image?',
    answer:
      'Keep the aspect ratio lock enabled. Set one dimension and Comprimage calculates the other from the original proportions.',
  },
  {
    category: 'resizing',
    question: 'Does upscaling use AI?',
    answer:
      'No. Photos use Lanczos resampling and pixel art uses hqx. These algorithms calculate new pixels from the source without inventing image detail.',
  },
  {
    category: 'resizing',
    question: 'What is the largest image I can process?',
    answer:
      'Input files can be up to 50 MiB and 25 megapixels per image. Output dimensions are also bounded to keep browser memory use predictable.',
  },
  {
    category: 'batch',
    question: 'How many images can I process at once?',
    answer:
      'A batch can hold up to 50 loaded images and 100 megapixels in total. Each image can be up to 25 megapixels and 50 MiB.',
  },
  {
    category: 'batch',
    question: 'Can I use different settings for each image?',
    answer:
      'Batch mode applies one output configuration to the whole set. Use the individual tools when each image needs different settings.',
  },
  {
    category: 'batch',
    question: 'Why is my batch taking a long time?',
    answer:
      'AVIF and JPEG XL at high effort require more processing time, and large source images take longer to decode. You can try WebP, reduce effort, or adjust worker concurrency in Settings.',
  },
]

export const FAQ_ENTRIES: Array<FaqEntry> = FAQ.map(
  ({ category: _category, ...entry }) => entry,
)
