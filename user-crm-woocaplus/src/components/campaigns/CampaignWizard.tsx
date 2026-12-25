"use client";
import Button from "@/components/ui/Button";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Step1Selection from "@/components/campaigns/steps/Step1Selection";
import Step2CampaignForm from "@/components/campaigns/steps/Step2CampaignForm";
import ValidationError from "@/components/ui/ValidationError";
import { clubApi } from "@/lib/club-api";
import { campaignKindToApi } from "@/lib/campaign-utils";
import type { CampaignRow } from "@/data/campaigns";
import { SkeletonForm } from "@/components/ui/Skeleton";
import {
  CAMPAIGN_KIND_LABELS,
  getCampaignTemplate,
  type CampaignFormState,
  type CampaignKind,
} from "@/data/campaign-templates";

const IconCheck = () => (
  <svg
    className="h-5 w-5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={3}
      d="M5 13l4 4L19 7"
    />
  </svg>
);

type Props = {
  mode?: "create" | "edit";
  campaignId?: string;
};

function emptyForm(): CampaignFormState {
  return getCampaignTemplate("welcome")!.defaults;
}

export default function CampaignWizard({
  mode = "create",
  campaignId,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEdit = mode === "edit" && !!campaignId;

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState<string | null>(null);

  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [form, setForm] = useState<CampaignFormState>(emptyForm);

  useEffect(() => {
    if (!selectedType) return;
    const template = getCampaignTemplate(selectedType);
    if (!template) return;
    // در ساخت جدید، با انتخاب نوع، پیش‌فرض‌ها را بارگذاری کن
    if (!isEdit) {
      setForm(template.defaults);
    }
  }, [selectedType, isEdit]);

  useEffect(() => {
    if (!isEdit || !campaignId) return;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const c = (await clubApi.getCampaign(campaignId)) as CampaignRow;
        if (cancelled) return;
        const meta = c.metadata || {};
        const kind =
          (meta.campaignKind as CampaignKind) ||
          (c.rawType === "birthday" ? "birthday" : "welcome");
        const template = getCampaignTemplate(kind);
        setSelectedType(kind);
        const savedForm = (meta.campaignForm || {}) as Partial<CampaignFormState>;
        const defaults = template?.defaults || emptyForm();
        setForm({
          ...defaults,
          ...savedForm,
          shareChannels: {
            ...defaults.shareChannels,
            ...(savedForm.shareChannels || {}),
          },
          channels: {
            ...defaults.channels,
            ...(savedForm.channels || {}),
          },
          profileFields: {
            ...defaults.profileFields,
            ...(savedForm.profileFields || {}),
          },
          name: c.name || savedForm.name || defaults.name || "",
          status:
            c.rawStatus === "paused" || c.status === "متوقف"
              ? "paused"
              : "active",
        });
        setStep(2);
      } catch (e: any) {
        if (!cancelled) setError(e.message || "بارگذاری کمپین ناموفق بود");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, campaignId]);

  useEffect(() => {
    if (isEdit) return;
    const title = searchParams.get("title");
    if (!title) return;
    setSelectedType("welcome");
    setForm((f) => ({ ...f, name: title }));
    setStep(2);
  }, [searchParams, isEdit]);

  const steps = [
    { id: 1, title: "انتخاب کمپین" },
    { id: 2, title: "تنظیمات کمپین" },
  ];

  const validateForm = (kind: CampaignKind) => {
    if (!form.name.trim()) throw new Error("نام کمپین الزامی است");
    if (kind === "referral") {
      if (!form.referrerRewardAmount)
        throw new Error("مقدار پاداش دعوت‌کننده الزامی است");
      if (!form.refereeRewardAmount)
        throw new Error("مقدار پاداش دعوت‌شونده الزامی است");
      const hasShare = Object.values(form.shareChannels || {}).some(Boolean);
      if (!hasShare)
        throw new Error("حداقل یک کانال اشتراک‌گذاری را انتخاب کنید");
      return;
    }
    if (!form.rewardAmount) {
      throw new Error("مقدار پاداش الزامی است");
    }
    const hasChannel = Object.values(form.channels).some(Boolean);
    if (!hasChannel) throw new Error("حداقل یک کانال ارسال را انتخاب کنید");
  };

  const buildPayload = () => {
    if (!selectedType) throw new Error("نوع کمپین را انتخاب کنید");
    const kind = selectedType as CampaignKind;
    const template = getCampaignTemplate(kind);
    if (!template) throw new Error("نوع کمپین نامعتبر است");
    validateForm(kind);

    const startAt = new Date().toISOString();
    const endAt = new Date(
      Date.now() + 365 * 86400000,
    ).toISOString();

    return {
      title: form.name.trim(),
      type: campaignKindToApi(kind),
      startAt,
      endAt,
      description: template.description,
      status: form.status,
      metadata: {
        campaignKind: kind,
        campaignKindLabel: CAMPAIGN_KIND_LABELS[kind],
        campaignForm: form,
        goal: CAMPAIGN_KIND_LABELS[kind],
        subtitle: form.triggerNote,
        benefits: [
          kind === "referral"
            ? `پاداش دعوت‌کننده: ${form.referrerRewardAmount}`
            : `پاداش: ${form.rewardAmount}`,
        ],
        howToEarnSteps: [],
        conditions: [form.triggerNote].filter(Boolean),
        products: [],
        categories: [],
      },
    };
  };

  const handleSubmit = async () => {
    try {
      setSaving(true);
      setError(null);
      const payload = buildPayload();
      if (isEdit && campaignId) {
        const updated = (await clubApi.updateCampaign(
          campaignId,
          payload,
        )) as { id: string };
        router.push(`/campaigns/${updated.id}`);
      } else {
        const created = (await clubApi.createCampaign(payload)) as {
          id: string;
        };
        router.push(`/campaigns/${created.id}`);
      }
    } catch (e: any) {
      setError(e.message || "ثبت کمپین ناموفق بود");
    } finally {
      setSaving(false);
    }
  };

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      if (!selectedType) {
        setError("نوع کمپین را انتخاب کنید");
        return;
      }
      setStep(2);
      return;
    }
    handleSubmit();
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <SkeletonForm fields={6} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-page pb-24 font-sans text-text-primary">
      <div className="container mx-auto max-w-3xl animate-in fade-in slide-in-from-bottom-4 px-4 py-6 duration-500 sm:py-8">
        <div className="mb-6 overflow-hidden rounded-2xl border border-border-base bg-bg-panel-alt">
          <div className="border-b border-border-base px-4 py-4 sm:px-6">
            <h1 className="text-lg font-bold text-text-primary sm:text-xl">
              {isEdit ? "ویرایش کمپین" : "ساخت کمپین جدید"}
            </h1>
            <p className="mt-1 text-xs text-text-muted sm:text-sm">
              نوع کمپین را انتخاب کنید و تنظیمات را تکمیل کنید.
            </p>
          </div>

          <div className="px-4 py-5 sm:px-6">
            <div className="relative mx-auto flex max-w-md items-start justify-between">
              <div className="absolute top-4 left-8 right-8 h-0.5 rounded-full bg-border-base" />
              <div
                className="absolute top-4 right-8 h-0.5 rounded-full bg-brand-700 transition-all duration-500 ease-out"
                style={{
                  width:
                    step <= 1
                      ? "0%"
                      : "calc(100% - 4rem)",
                }}
              />
              {steps.map((s) => (
                <div
                  key={s.id}
                  className="relative z-10 flex w-24 flex-col items-center gap-2"
                >
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-bold transition-all ${
                      step >= s.id
                        ? "border-brand-700 bg-brand-700 text-text-inverse shadow-brand"
                        : "border-border-base bg-bg-panel-alt text-text-muted"
                    }`}
                  >
                    {step > s.id ? <IconCheck /> : s.id}
                  </div>
                  <span
                    className={`text-center text-[10px] font-medium md:text-xs ${
                      step >= s.id ? "text-brand-900" : "text-text-muted"
                    }`}
                  >
                    {s.title}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <ValidationError
          show={!!error}
          message={error || ""}
          type="error"
          position="inline"
          onClose={() => setError(null)}
        />

        {step === 1 && (
          <Step1Selection
            selectedType={selectedType}
            setSelectedType={setSelectedType}
          />
        )}
        {step === 2 && selectedType && (
          <Step2CampaignForm
            kind={selectedType as CampaignKind}
            form={form}
            setForm={setForm}
          />
        )}
      </div>

      <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-border-panel bg-bg-panel p-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <div className="container mx-auto flex max-w-3xl items-center justify-between">
          <Button
            type="button"
            onClick={handleBack}
            disabled={step === 1}
            variant="secondary"
            size="lg"
            hideIcon
            className="h-12 min-w-[8rem] px-6"
          >
            ← بازگشت
          </Button>

          <Button
            type="button"
            onClick={handleNext}
            disabled={saving || (step === 1 && !selectedType)}
            variant={step === 2 ? "submitted" : "primary"}
            size="lg"
            hideIcon={!saving}
            loading={saving}
            className="h-12 min-w-[10rem] px-10"
          >
            {step === 2
              ? saving
                ? "در حال ذخیره..."
                : isEdit
                  ? "ذخیره تغییرات"
                  : "ثبت نهایی کمپین"
              : "مرحله بعد"}
          </Button>
        </div>
      </div>
    </div>
  );
}
