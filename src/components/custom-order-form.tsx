"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { Check, ChevronLeft, ImagePlus, X } from "lucide-react";
import { framesForSize } from "@/lib/frames";
import type { CustomOrderOptions } from "@/lib/custom-order-options";
import { formatPrice } from "@/lib/pricing";

type Props = { options: CustomOrderOptions };

const STEPS = [
  { id: 1, title: "Your words", hint: "What should we write?" },
  { id: 2, title: "Artwork", hint: "Medium, size, and frame" },
  { id: 3, title: "Delivery", hint: "Name and address" },
  { id: 4, title: "Review", hint: "Confirm details" },
] as const;

function dimensionsForSize(label: string) {
  const grouped = label.match(/\(([^)]+)\)/);
  const raw = grouped?.[1] ?? label.match(/\d+\s*[x×]\s*\d+\s*(?:in)?/i)?.[0] ?? label;
  return raw.replace(/x/gi, "×").replace(/\s+/g, " ").trim();
}

function uniqueFramesByColor(frames: ReturnType<typeof framesForSize>) {
  const unique = new Map<string, (typeof frames)[number]>();
  for (const frame of frames) {
    const key = frame.color.trim().toLowerCase();
    const current = unique.get(key);
    if (!current || frame.price < current.price) unique.set(key, frame);
  }
  return [...unique.values()];
}

function sizeTitle(label: string) {
  const category = label.trim().match(/^(Small|Medium|Large)\b/i)?.[0];
  const dimensions = label.match(/(\d+)\s*[x×]\s*(\d+)/i);
  if (category && dimensions) return `${category} · ${dimensions[1]}×${dimensions[2]} in`;
  return dimensionsForSize(label);
}

export function CustomOrderForm({ options }: Props) {
  const firstType = options.paintingTypes[0];
  const [step, setStep] = useState(1);
  const [typeSlug, setTypeSlug] = useState(firstType?.slug ?? "");
  const [sizeLabel, setSizeLabel] = useState(firstType?.sizes[0]?.label ?? "");
  const [requestedText, setRequestedText] = useState("");
  const [designNotes, setDesignNotes] = useState("");
  const [referenceImageUrl, setReferenceImageUrl] = useState("");
  const [referenceImageName, setReferenceImageName] = useState("");
  const [uploadingReference, setUploadingReference] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [customer, setCustomer] = useState({ name: "", phone: "", address: "", city: "" });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [stepError, setStepError] = useState("");
  const [orderId, setOrderId] = useState("");
  const [selectedFrameId, setSelectedFrameId] = useState("");

  const selectedType = options.paintingTypes.find((type) => type.slug === typeSlug) ?? firstType;
  const selectedSize = selectedType?.sizes.find((size) => size.label === sizeLabel) ?? selectedType?.sizes[0];
  const sizeCategories = ["Small", "Medium", "Large"] as const;
  const selectedCategory =
    sizeCategories.find((category) =>
      selectedSize?.label.toLowerCase().startsWith(category.toLowerCase()),
    ) ?? "Small";
  const categorySizes =
    selectedType?.sizes.filter((size) =>
      size.label.toLowerCase().startsWith(selectedCategory.toLowerCase()),
    ) ?? [];
  const availableFrames = selectedType?.framesEnabled
    ? uniqueFramesByColor(framesForSize(options.frames, selectedSize?.label ?? ""))
    : [];
  const selectedFrame = availableFrames.find((frame) => frame._id === selectedFrameId);
  const total = (selectedSize?.price ?? 0) + (selectedFrame?.price ?? 0);
  const currentStep = STEPS[step - 1] ?? STEPS[0];

  const summaryRows = useMemo(
    () => [
      { label: "Calligraphy", value: requestedText.trim() || "Your chosen text" },
      { label: "Type", value: selectedType?.name ?? "—" },
      { label: "Size", value: selectedSize ? sizeTitle(selectedSize.label) : "—" },
      { label: "Frame", value: selectedFrame ? selectedFrame.color : "No frame" },
      { label: "Painting", value: formatPrice(selectedSize?.price ?? 0) },
    ],
    [requestedText, selectedFrame, selectedSize, selectedType],
  );

  function selectType(nextTypeSlug: string) {
    const nextType = options.paintingTypes.find((type) => type.slug === nextTypeSlug);
    setTypeSlug(nextTypeSlug);
    setSizeLabel(nextType?.sizes[0]?.label ?? "");
    setSelectedFrameId("");
  }

  function selectSize(nextSizeLabel: string) {
    setSizeLabel(nextSizeLabel);
    setSelectedFrameId("");
  }

  function validateStep(targetStep: number) {
    if (targetStep === 1 && !requestedText.trim()) {
      return "Please enter the verse, name, or phrase you would like written.";
    }
    if (targetStep === 2 && (!selectedType || !selectedSize)) {
      return "Please choose a painting type and size.";
    }
    if (targetStep === 3) {
      if (!customer.name.trim() || !customer.phone.trim() || !customer.city.trim() || !customer.address.trim()) {
        return "Please complete your name, phone, city, and delivery address.";
      }
    }
    return "";
  }

  function goToStep(nextStep: number) {
    if (nextStep > step) {
      for (let current = step; current < nextStep; current += 1) {
        const message = validateStep(current);
        if (message) {
          setStep(current);
          setStepError(message);
          return;
        }
      }
    }
    setStepError("");
    setError("");
    setStep(nextStep);
  }

  async function placeOrder() {
    const wordsError = validateStep(1);
    const artworkError = validateStep(2);
    const deliveryError = validateStep(3);
    const firstError = wordsError || artworkError || deliveryError;
    if (firstError) {
      setStep(wordsError ? 1 : artworkError ? 2 : 3);
      setStepError(firstError);
      return;
    }

    setError("");
    setPending(true);

    try {
      const response = await fetch("/api/custom-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paintingTypeSlug: selectedType?.slug,
          size: selectedSize?.label,
          requestedText,
          designNotes,
          referenceImageUrl,
          customer,
          frameId: selectedFrame?._id,
        }),
      });
      const body = (await response.json()) as { _id?: string; error?: string };
      if (!response.ok || !body._id) {
        setError(body.error || "Could not place your custom order");
        return;
      }
      setOrderId(body._id);
    } catch {
      setError("A connection error prevented your order from being placed. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < STEPS.length) {
      goToStep(step + 1);
      return;
    }
    await placeOrder();
  }

  async function uploadReference(file: File) {
    setUploadError("");
    if (file.size > 4 * 1024 * 1024) {
      setUploadError("Image must be smaller than 4 MB.");
      return;
    }

    const data = new FormData();
    data.set("file", file);
    setUploadingReference(true);
    try {
      const response = await fetch("/api/custom-orders/reference-image", {
        method: "POST",
        body: data,
      });
      const result = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !result.url) {
        setUploadError(result.error || "Could not upload this image.");
        return;
      }
      setReferenceImageUrl(result.url);
      setReferenceImageName(file.name);
    } catch {
      setUploadError("A connection error prevented the image upload.");
    } finally {
      setUploadingReference(false);
    }
  }

  if (orderId) {
    return (
      <section className="border border-line bg-cream/50 px-6 py-14 text-center sm:px-10">
        <span className="mx-auto flex h-11 w-11 items-center justify-center border border-gold text-burnt-orange">
          <Check size={20} />
        </span>
        <p className="sf-kicker mt-5">Commission received</p>
        <h2 className="mt-2 font-serif text-3xl">We will be in touch</h2>
        <p className="mx-auto mt-3 max-w-lg font-sans text-sm leading-7 text-muted">
          Your custom order is saved. Our studio will confirm the calligraphy details and
          delivery with you shortly.
        </p>
        <p className="mt-5 font-sans text-xs tracking-[0.14em] text-muted uppercase">
          Reference {orderId} · {formatPrice(total)}
        </p>
        <Link href="/shop" className="sf-btn mt-7">
          Continue browsing
        </Link>
      </section>
    );
  }

  if (!selectedType || !selectedSize) {
    return (
      <p className="border border-line bg-cream/40 p-6 font-serif text-lg text-muted">
        Custom pricing is not available right now. Please contact the studio to place a commission.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit}>
      <ol className="sf-wizard-steps" aria-label="Custom order steps">
        {STEPS.map((item) => {
          const complete = item.id < step;
          const active = item.id === step;
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => goToStep(item.id)}
                className={`sf-wizard-step ${active ? "is-active" : ""} ${complete ? "is-complete" : ""}`}
                aria-current={active ? "step" : undefined}
                aria-label={`${item.id}. ${item.title}`}
              >
                <span className="sf-wizard-index">{complete ? <Check size={14} /> : item.id}</span>
                <span className="min-w-0">
                  <span className="block font-medium leading-5">{item.title}</span>
                  <span className="mt-0.5 hidden text-xs leading-4 text-muted sm:block">{item.hint}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <div className="min-w-0">
        <section className="border border-line bg-ivory p-5 sm:p-7">
          <p className="sf-kicker">
            Step {step} of {STEPS.length}
          </p>
          <h2 className="mt-2 font-serif text-2xl sm:text-3xl">{currentStep.title}</h2>
          <p className="mt-2 font-sans text-sm leading-6 text-muted">{currentStep.hint}</p>

          {step === 1 ? (
            <div className="mt-6">
              <label htmlFor="requested-text" className="font-sans text-[0.72rem] tracking-[0.16em] text-muted uppercase">
                Verse, name, or phrase
              </label>
              <input
                id="requested-text"
                required
                maxLength={120}
                value={requestedText}
                onChange={(event) => {
                  setRequestedText(event.target.value);
                  if (stepError) setStepError("");
                }}
                placeholder="Example: Ayat-ul-Kursi, or a family name"
                className="mt-2 w-full border border-line bg-white px-4 py-3.5 font-serif text-lg outline-none transition-all hover:border-gold focus:border-gold focus:ring-2 focus:ring-gold/10"
              />
              <p className="mt-2 text-right font-sans text-xs text-muted">{requestedText.length}/120</p>

              <label htmlFor="design-notes" className="mt-4 block font-sans text-[0.72rem] tracking-[0.16em] text-muted uppercase">
                Design notes <span className="normal-case tracking-normal">(optional)</span>
              </label>
              <textarea
                id="design-notes"
                rows={4}
                maxLength={500}
                value={designNotes}
                onChange={(event) => setDesignNotes(event.target.value)}
                placeholder="Preferred colours, layout, background, or any other detail"
                className="mt-2 w-full resize-y border border-line bg-white px-4 py-3 font-sans text-sm leading-6 outline-none transition-all hover:border-gold focus:border-gold focus:ring-2 focus:ring-gold/10"
              />
              <p className="mt-2 text-right font-sans text-xs text-muted">{designNotes.length}/500</p>

              <div className="mt-5">
                <p className="font-sans text-[0.72rem] tracking-[0.16em] text-muted uppercase">
                  Reference image <span className="normal-case tracking-normal">(optional)</span>
                </p>
                <p className="mt-2 font-sans text-xs leading-5 text-muted">
                  Share a photo for colours or layout. JPG, PNG, or WebP, up to 4 MB.
                </p>
                {referenceImageUrl ? (
                  <div className="mt-3 flex items-center gap-3 border border-line bg-cream/40 p-3">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden bg-parchment">
                      <Image src={referenceImageUrl} alt="Uploaded reference" fill sizes="64px" className="object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-sans text-sm">{referenceImageName}</p>
                      <p className="mt-1 font-sans text-xs text-muted">Uploaded</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setReferenceImageUrl("");
                        setReferenceImageName("");
                      }}
                      aria-label="Remove reference image"
                      className="flex h-9 w-9 shrink-0 items-center justify-center text-muted hover:text-ink"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="reference-image"
                    className="mt-3 flex min-h-28 w-full cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-gold/70 bg-cream/35 px-5 py-6 text-center font-sans text-sm text-ink transition-colors hover:border-gold hover:bg-cream/70"
                  >
                    <ImagePlus size={18} strokeWidth={1.5} />
                    {uploadingReference ? "Uploading image…" : "Tap to add a reference image"}
                    <input
                      id="reference-image"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={uploadingReference || pending}
                      onChange={async (event) => {
                        const input = event.currentTarget;
                        const file = input.files?.[0];
                        input.value = "";
                        if (file) await uploadReference(file);
                      }}
                    />
                  </label>
                )}
                {uploadError ? (
                  <p role="alert" className="mt-2 font-sans text-sm text-burnt-orange">
                    {uploadError}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="mt-6 space-y-7">
              <div>
                <p className="font-sans text-[0.72rem] tracking-[0.16em] text-muted uppercase">Painting type</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {options.paintingTypes.map((type) => {
                    const active = type.slug === selectedType.slug;
                    const fromPrice = Math.min(...type.sizes.map((size) => size.price));
                    return (
                      <button
                        key={type.slug}
                        type="button"
                        aria-pressed={active}
                        onClick={() => selectType(type.slug)}
                        className={`border px-4 py-4 text-left transition-colors ${
                          active ? "border-ink bg-cream" : "border-line bg-white hover:border-gold"
                        }`}
                      >
                        <span className="block font-serif text-xl">{type.name}</span>
                        <span className="mt-1 block font-sans text-sm text-muted">From {formatPrice(fromPrice)}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 font-sans text-xs leading-5 text-muted">
                  Choose a medium first. The starting price is the lowest listed piece in that medium.
                </p>
              </div>

              <div>
                <p className="font-sans text-[0.72rem] tracking-[0.16em] text-muted uppercase">Painting size</p>
                <div className="mt-3 grid grid-cols-3 overflow-hidden rounded-[10px] border border-line" role="group" aria-label="Size category">
                  {sizeCategories.map((category) => {
                    const hasCategory = selectedType.sizes.some((size) =>
                      size.label.toLowerCase().startsWith(category.toLowerCase()),
                    );
                    const active = selectedCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        disabled={!hasCategory}
                        aria-pressed={active}
                        onClick={() => {
                          const firstSize = selectedType.sizes.find((size) =>
                            size.label.toLowerCase().startsWith(category.toLowerCase()),
                          );
                          if (firstSize) selectSize(firstSize.label);
                        }}
                        className={`min-h-11 px-2 font-medium transition-colors disabled:opacity-40 ${
                          active ? "bg-[#b6532d] text-ivory" : "bg-white text-ink hover:bg-cream"
                        } ${category !== "Small" ? "border-l border-line" : ""}`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {categorySizes.map((size) => {
                    const active = size.label === selectedSize.label;
                    return (
                      <button
                        key={size.label}
                        type="button"
                        aria-pressed={active}
                        onClick={() => selectSize(size.label)}
                        className={`border px-4 py-4 text-left transition-colors ${
                          active ? "border-ink bg-cream" : "border-line bg-white hover:border-gold"
                        }`}
                      >
                        <span className="block font-medium">{sizeTitle(size.label)}</span>
                        <span className="mt-1 block font-sans text-sm text-muted">{formatPrice(size.price)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedType.framesEnabled ? (
                <div>
                  <p className="font-sans text-[0.72rem] tracking-[0.16em] text-muted uppercase">Frame</p>
                  {availableFrames.length > 0 ? (
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      <button
                        type="button"
                        aria-pressed={selectedFrameId === ""}
                        onClick={() => setSelectedFrameId("")}
                        className={`border px-3 py-3 text-left text-sm ${
                          selectedFrameId === "" ? "border-ink bg-cream" : "border-line bg-white hover:border-gold"
                        }`}
                      >
                        No frame
                      </button>
                      {availableFrames.map((frame) => (
                        <button
                          key={frame._id}
                          type="button"
                          aria-pressed={selectedFrameId === frame._id}
                          onClick={() => setSelectedFrameId(frame._id)}
                          className={`border px-3 py-3 text-left ${
                            selectedFrameId === frame._id ? "border-ink bg-cream" : "border-line bg-white hover:border-gold"
                          }`}
                        >
                          <span className="block text-sm">{frame.color}</span>
                          <span className="mt-1 block text-xs text-muted">+ {formatPrice(frame.price)}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-muted">No matching frames available for this size.</p>
                  )}
                </div>
              ) : null}
            </div>
          ) : null}

          {step === 3 ? (
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-1">
                <span className="font-sans text-[0.72rem] tracking-[0.16em] text-muted uppercase">Full name</span>
                <input
                  required
                  maxLength={100}
                  autoComplete="name"
                  placeholder="Your name"
                  value={customer.name}
                  onChange={(event) => setCustomer({ ...customer, name: event.target.value })}
                  className="mt-2 h-12 w-full border border-line bg-white px-4 outline-none transition-all hover:border-gold focus:border-gold focus:ring-2 focus:ring-gold/10"
                />
              </label>
              <label className="block">
                <span className="font-sans text-[0.72rem] tracking-[0.16em] text-muted uppercase">Phone</span>
                <input
                  required
                  maxLength={32}
                  autoComplete="tel"
                  placeholder="03xx xxxxxxx"
                  value={customer.phone}
                  onChange={(event) => setCustomer({ ...customer, phone: event.target.value })}
                  className="mt-2 h-12 w-full border border-line bg-white px-4 outline-none transition-all hover:border-gold focus:border-gold focus:ring-2 focus:ring-gold/10"
                />
              </label>
              <label className="block">
                <span className="font-sans text-[0.72rem] tracking-[0.16em] text-muted uppercase">City</span>
                <input
                  required
                  maxLength={100}
                  autoComplete="address-level2"
                  placeholder="Lahore"
                  value={customer.city}
                  onChange={(event) => setCustomer({ ...customer, city: event.target.value })}
                  className="mt-2 h-12 w-full border border-line bg-white px-4 outline-none transition-all hover:border-gold focus:border-gold focus:ring-2 focus:ring-gold/10"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="font-sans text-[0.72rem] tracking-[0.16em] text-muted uppercase">Delivery address</span>
                <input
                  required
                  maxLength={300}
                  autoComplete="street-address"
                  placeholder="House, street, area"
                  value={customer.address}
                  onChange={(event) => setCustomer({ ...customer, address: event.target.value })}
                  className="mt-2 h-12 w-full border border-line bg-white px-4 outline-none transition-all hover:border-gold focus:border-gold focus:ring-2 focus:ring-gold/10"
                />
              </label>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="mt-6 space-y-4">
              <div className="border border-line bg-cream/40 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="sf-kicker">Calligraphy</p>
                    <p className="mt-1 font-serif text-xl">{requestedText.trim()}</p>
                    {designNotes.trim() ? (
                      <p className="mt-2 font-sans text-sm leading-6 text-muted">{designNotes.trim()}</p>
                    ) : null}
                  </div>
                  <button type="button" className="text-sm text-burnt-orange" onClick={() => goToStep(1)}>
                    Edit
                  </button>
                </div>
              </div>
              <div className="border border-line bg-cream/40 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="sf-kicker">Artwork</p>
                    <p className="mt-1 font-medium">
                      {selectedType.name} · {sizeTitle(selectedSize.label)}
                    </p>
                    <p className="mt-1 font-sans text-sm text-muted">
                      {selectedFrame ? `${selectedFrame.color} frame` : "No frame"}
                    </p>
                  </div>
                  <button type="button" className="text-sm text-burnt-orange" onClick={() => goToStep(2)}>
                    Edit
                  </button>
                </div>
              </div>
              <div className="border border-line bg-cream/40 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="sf-kicker">Delivery</p>
                    <p className="mt-1 font-medium">{customer.name}</p>
                    <p className="mt-1 font-sans text-sm leading-6 text-muted">
                      {customer.phone}
                      <br />
                      {customer.address}, {customer.city}
                    </p>
                  </div>
                  <button type="button" className="text-sm text-burnt-orange" onClick={() => goToStep(3)}>
                    Edit
                  </button>
                </div>
              </div>
              {referenceImageUrl ? (
                <div className="flex items-center gap-3 border border-line bg-cream/40 p-3">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden bg-parchment">
                    <Image src={referenceImageUrl} alt="" fill sizes="56px" className="object-cover" />
                  </div>
                  <p className="font-sans text-sm">Reference image attached</p>
                </div>
              ) : null}
            </div>
          ) : null}

          {stepError ? (
            <p role="alert" className="mt-5 font-sans text-sm text-burnt-orange">
              {stepError}
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="mt-5 font-sans text-sm text-burnt-orange">
              {error}
            </p>
          ) : null}

          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => goToStep(step - 1)}
                className="sf-btn-ghost inline-flex min-h-12 items-center justify-center gap-2 px-5"
              >
                <ChevronLeft size={16} />
                Back
              </button>
            ) : (
              <span />
            )}
            {step < STEPS.length ? (
              <button type="submit" disabled={uploadingReference} className="sf-btn w-full sm:w-auto">
                Continue
              </button>
            ) : (
              <button type="submit" disabled={pending || uploadingReference} className="sf-btn w-full sm:w-auto">
                {pending ? "Submitting commission…" : `Place custom order · ${formatPrice(total)}`}
              </button>
            )}
          </div>
        </section>
      </div>

      <aside className="border border-line bg-cream/45 p-5 lg:sticky lg:top-28">
        <p className="sf-kicker">Order summary</p>
        <h2 className="mt-2 font-serif text-2xl">Your commission</h2>
        <dl className="mt-5 divide-y divide-line border-y border-line font-sans text-sm">
          {summaryRows.map((row) => (
            <div key={row.label} className="flex justify-between gap-4 py-3">
              <dt className="text-muted">{row.label}</dt>
              <dd className="max-w-[65%] text-right font-medium text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex items-baseline justify-between gap-4 pt-4">
          <span className="font-sans text-xs tracking-[0.16em] uppercase">Estimated total</span>
          <span className="font-serif text-2xl">{formatPrice(total)}</span>
        </div>
        <p className="mt-3 font-sans text-xs leading-5 text-muted">
          The studio will confirm your design and delivery details after receiving the commission.
        </p>
      </aside>
      </div>
    </form>
  );
}
