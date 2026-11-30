import { adminImage } from "../../lib/image";
import CardBox from "../../components/shared/CardBox";

// Where the image stays anchored when the storefront crops it to fit the
// banner (CSS object-position values).
export const FOCUS_OPTIONS = [
  { value: "center", label: "Center" },
  { value: "left center", label: "Left" },
  { value: "right center", label: "Right" },
  { value: "center top", label: "Top" },
  { value: "center bottom", label: "Bottom" },
  { value: "left top", label: "Top left" },
  { value: "right top", label: "Top right" },
  { value: "left bottom", label: "Bottom left" },
  { value: "right bottom", label: "Bottom right" },
];

// Same frames the storefront uses at each breakpoint.
const FRAMES = [
  { label: "Desktop (16:5)", ratio: "16 / 5" },
  { label: "Laptop (16:6)", ratio: "16 / 6" },
  { label: "Tablet (4:3)", ratio: "4 / 3" },
];

interface Props {
  desktopPreview: string;
  imagePosition: string;
  onImagePositionChange: (value: string) => void;
  mobilePreview: string;
  onMobileFileChange: (file: File | null, preview: string) => void;
  onRemoveMobile?: () => void;
  mobileImagePosition?: string;
  onMobileImagePositionChange?: (value: string) => void;
}

const selectClass =
  "w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary";

const BannerResponsiveFields = ({
  desktopPreview,
  imagePosition,
  onImagePositionChange,
  mobilePreview,
  onMobileFileChange,
  onRemoveMobile,
}: Props) => {
  const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => onMobileFileChange(file, reader.result as string);
    reader.readAsDataURL(file);
  };

  const phoneSrc = mobilePreview || desktopPreview;

  return (
    <CardBox>
      <h5 className="mb-1 text-lg font-semibold">Responsive Display</h5>
      <p className="mb-5 text-sm text-gray-500">
        Tablets and larger screens crop the desktop image to fit; choose which
        part stays visible. Phones always show the whole image (mobile image if
        uploaded, otherwise the desktop image) at its natural height.
      </p>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium">
            Desktop image focus
          </label>
          <select
            value={imagePosition}
            onChange={(e) => onImagePositionChange(e.target.value)}
            className={selectClass}
          >
            {FOCUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Mobile Banner Image (optional)
          </label>
          <p className="mb-2 text-xs text-gray-500">
            Recommended 750 × 1000 px (3:4); shown in full, never cropped. If no mobile image is uploaded,
            the desktop image is used on phones.
          </p>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              handleFile(e);
              e.target.value = "";
            }}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
          {mobilePreview && (
            <div className="mt-3 w-28 overflow-hidden rounded border border-gray-200 bg-gray-50">
              <img src={adminImage(mobilePreview)} alt="Mobile banner preview" className="block h-auto w-full" />
            </div>
          )}
          {mobilePreview && onRemoveMobile && (
            <button
              type="button"
              onClick={onRemoveMobile}
              className="mt-2 text-xs font-medium text-red-600 hover:underline"
            >
              Remove mobile image (use desktop image on phones)
            </button>
          )}
        </div>
      </div>

      {desktopPreview && (
        <div className="mt-6">
          <p className="mb-3 text-sm text-gray-500">How it will be cropped</p>
          <div className="flex flex-wrap items-end gap-4">
            {FRAMES.map((f) => (
              <figure key={f.label} className="w-40">
                <div
                  className="w-full overflow-hidden rounded border border-gray-200 bg-gray-100"
                  style={{ aspectRatio: f.ratio }}
                >
                  <img
                    src={adminImage(desktopPreview)}
                    alt=""
                    className="h-full w-full object-cover"
                    style={{ objectPosition: imagePosition }}
                  />
                </div>
                <figcaption className="mt-1 text-xs text-gray-500">
                  {f.label}
                </figcaption>
              </figure>
            ))}
            {phoneSrc && (
              <figure className="w-24">
                <div className="w-full overflow-hidden rounded border border-gray-200 bg-gray-100">
                  <img src={adminImage(phoneSrc)} alt="" className="block h-auto w-full" />
                </div>
                <figcaption className="mt-1 text-xs text-gray-500">
                  Mobile (full image)
                </figcaption>
              </figure>
            )}
          </div>
        </div>
      )}
    </CardBox>
  );
};

export default BannerResponsiveFields;
