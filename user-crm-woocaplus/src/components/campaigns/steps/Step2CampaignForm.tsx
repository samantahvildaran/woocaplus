"use client";

import InputField from "@/components/ui/InputField";
import CustomDropdown from "@/components/ui/CustomDropdown";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import {
  CAMPAIGN_KIND_LABELS,
  REFEREE_REWARD_OPTIONS,
  REFERRER_GRANT_OPTIONS,
  REFERRER_REWARD_OPTIONS,
  REWARD_TYPE_OPTIONS,
  SHARE_CHANNEL_OPTIONS,
  USAGE_LIMIT_OPTIONS,
  type CampaignFormState,
  type CampaignKind,
} from "@/data/campaign-templates";

type Props = {
  kind: CampaignKind;
  form: CampaignFormState;
  setForm: (next: CampaignFormState) => void;
};

function FieldBlock({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`w-full space-y-2 ${className}`}>{children}</div>;
}

function StatusToggle({
  value,
  onChange,
}: {
  value: "active" | "paused";
  onChange: (v: "active" | "paused") => void;
}) {
  return (
    <FieldBlock>
      <label className="px-1 text-[13px] font-medium text-text-primary">
        وضعیت
      </label>
      <div className="grid w-full grid-cols-2 gap-2">
        {(
          [
            { id: "active", label: "فعال" },
            { id: "paused", label: "غیرفعال" },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`h-11 rounded-xl border text-sm font-medium transition-colors ${
              value === opt.id
                ? "border-brand-700 bg-bg-brand-soft text-brand-900"
                : "border-border-base bg-bg-panel text-text-secondary hover:border-brand-700/40"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </FieldBlock>
  );
}

function ChannelsField({
  form,
  setForm,
  options,
}: {
  form: CampaignFormState;
  setForm: (next: CampaignFormState) => void;
  options: { key: keyof CampaignFormState["channels"]; label: string }[];
}) {
  return (
    <FieldBlock>
      <label className="px-1 text-[13px] font-medium text-text-primary">
        کانال اطلاع‌رسانی / ارسال
      </label>
      <div className="flex w-full flex-wrap gap-4 rounded-xl border border-border-base bg-bg-panel px-4 py-3">
        {options.map((opt) => (
          <CustomCheckbox
            key={opt.key}
            label={opt.label}
            checked={form.channels[opt.key]}
            onChange={(checked) =>
              setForm({
                ...form,
                channels: { ...form.channels, [opt.key]: checked },
              })
            }
          />
        ))}
      </div>
    </FieldBlock>
  );
}

export default function Step2CampaignForm({ kind, form, setForm }: Props) {
  const rewardOptions = REWARD_TYPE_OPTIONS[kind] || [];
  const usageOptions = USAGE_LIMIT_OPTIONS.filter((o) => {
    if (kind === "welcome" || kind === "profile_completion")
      return o.value === "once_per_user";
    if (kind === "winback")
      return o.value === "once_per_period" || o.value === "once_per_user";
    if (kind === "birthday") return o.value === "once_per_year";
    if (kind === "abandoned_cart") return o.value === "per_abandonment";
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="mb-1 text-xl font-bold text-text-primary">
          فرم کمپین {CAMPAIGN_KIND_LABELS[kind]}
        </h2>
        <p className="text-sm text-text-secondary">
          فیلدهای زیر را مطابق نیاز کمپین تکمیل کنید.
        </p>
      </div>

      <div className="space-y-5 rounded-2xl border border-border-base bg-bg-panel-alt p-4 sm:p-6">
        <InputField
          label="نام کمپین"
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="نام کمپین"
          className="w-full"
        />

        <FieldBlock>
          <label className="px-1 text-[13px] font-medium text-text-primary">
            تریگر (شرط اجرا)
          </label>
          <div className="w-full rounded-xl border border-border-base bg-bg-panel px-4 py-3 text-[13px] text-text-secondary">
            {form.triggerNote}
            {kind === "winback" && (
              <span className="mt-2 block text-text-muted">
                پیش‌فرض: {form.inactiveDays || "۶۰"} روز بدون خرید
              </span>
            )}
          </div>
        </FieldBlock>

        {kind === "winback" && (
          <InputField
            label="تعداد روز بدون خرید (X)"
            type="number"
            required
            value={form.inactiveDays}
            onChange={(e) =>
              setForm({ ...form, inactiveDays: e.target.value })
            }
            placeholder="۶۰"
            className="w-full"
          />
        )}

        {kind === "abandoned_cart" && (
          <InputField
            label="ساعات رها شدن سبد برای تریگر"
            type="number"
            required
            value={form.abandonHours}
            onChange={(e) =>
              setForm({ ...form, abandonHours: e.target.value })
            }
            placeholder="۲۴"
            className="w-full"
          />
        )}

        {kind === "profile_completion" && (
          <FieldBlock>
            <label className="px-1 text-[13px] font-medium text-text-primary">
              فیلدهای لازم برای تکمیل
            </label>
            <div className="flex w-full flex-wrap gap-4 rounded-xl border border-border-base bg-bg-panel px-4 py-3">
              <CustomCheckbox
                label="شماره تماس"
                checked={form.profileFields.phone}
                onChange={(checked) =>
                  setForm({
                    ...form,
                    profileFields: { ...form.profileFields, phone: checked },
                  })
                }
              />
              <CustomCheckbox
                label="آدرس"
                checked={form.profileFields.address}
                onChange={(checked) =>
                  setForm({
                    ...form,
                    profileFields: { ...form.profileFields, address: checked },
                  })
                }
              />
              <CustomCheckbox
                label="تاریخ تولد"
                checked={form.profileFields.birthday}
                onChange={(checked) =>
                  setForm({
                    ...form,
                    profileFields: {
                      ...form.profileFields,
                      birthday: checked,
                    },
                  })
                }
              />
            </div>
          </FieldBlock>
        )}

        {kind === "referral" ? (
          <>
            <CustomDropdown
              label="نوع پاداش دعوت‌کننده"
              required
              options={REFERRER_REWARD_OPTIONS}
              value={form.referrerRewardType}
              onChange={(v) => setForm({ ...form, referrerRewardType: v })}
              placeholder="انتخاب کنید"
            />
            <InputField
              label={
                form.referrerRewardType === "percent_discount"
                  ? "مقدار پاداش دعوت‌کننده (٪)"
                  : form.referrerRewardType === "fixed_points"
                    ? "مقدار پاداش دعوت‌کننده (امتیاز)"
                    : "مقدار پاداش دعوت‌کننده (تومان)"
              }
              type="number"
              required
              value={form.referrerRewardAmount}
              onChange={(e) =>
                setForm({ ...form, referrerRewardAmount: e.target.value })
              }
              placeholder={
                form.referrerRewardType === "percent_discount"
                  ? "۱۰"
                  : form.referrerRewardType === "fixed_points"
                    ? "۲۰۰"
                    : "۲۰۰۰۰"
              }
              className="w-full"
            />
            <CustomDropdown
              label="نوع پاداش دعوت‌شونده"
              required
              options={REFEREE_REWARD_OPTIONS}
              value={form.refereeRewardType}
              onChange={(v) => setForm({ ...form, refereeRewardType: v })}
              placeholder="انتخاب کنید"
            />
            <InputField
              label={
                form.refereeRewardType === "first_purchase_code"
                  ? "مقدار پاداش دعوت‌شونده (٪)"
                  : "مقدار پاداش دعوت‌شونده (تومان)"
              }
              type="number"
              required
              value={form.refereeRewardAmount}
              onChange={(e) =>
                setForm({ ...form, refereeRewardAmount: e.target.value })
              }
              placeholder={
                form.refereeRewardType === "first_purchase_code" ? "۱۰" : "۲۰۰۰۰"
              }
              className="w-full"
            />
            <CustomDropdown
              label="شرط اعطای پاداش دعوت‌کننده"
              required
              options={REFERRER_GRANT_OPTIONS}
              value={form.referrerGrantCondition}
              onChange={(v) =>
                setForm({ ...form, referrerGrantCondition: v })
              }
              placeholder="انتخاب شرط"
            />
            <InputField
              label="حداقل مبلغ خرید برای فعال‌سازی پاداش (تومان)"
              type="number"
              value={form.minPurchaseAmount}
              onChange={(e) =>
                setForm({ ...form, minPurchaseAmount: e.target.value })
              }
              placeholder="۲۰۰۰۰۰"
              className="w-full"
            />
            <FieldBlock>
              <label className="px-1 text-[13px] font-medium text-text-primary">
                سقف تعداد دعوت مجاز
              </label>
              <div className="mb-2">
                <CustomCheckbox
                  label="نامحدود"
                  checked={form.maxInvitesUnlimited}
                  onChange={(checked) =>
                    setForm({ ...form, maxInvitesUnlimited: checked })
                  }
                />
              </div>
              {!form.maxInvitesUnlimited && (
                <InputField
                  label="حداکثر تعداد دعوت (مثلاً ۱۰ نفر در ماه)"
                  type="number"
                  value={form.maxInvites}
                  onChange={(e) =>
                    setForm({ ...form, maxInvites: e.target.value })
                  }
                  placeholder="۱۰"
                  className="w-full"
                />
              )}
            </FieldBlock>
            <FieldBlock>
              <label className="px-1 text-[13px] font-medium text-text-primary">
                مدت اعتبار لینک دعوت
              </label>
              <div className="mb-2">
                <CustomCheckbox
                  label="نامحدود"
                  checked={form.linkValidityUnlimited}
                  onChange={(checked) =>
                    setForm({ ...form, linkValidityUnlimited: checked })
                  }
                />
              </div>
              {!form.linkValidityUnlimited && (
                <InputField
                  label="مدت اعتبار (روز)"
                  type="number"
                  value={form.linkValidityDays}
                  onChange={(e) =>
                    setForm({ ...form, linkValidityDays: e.target.value })
                  }
                  placeholder="۳۰"
                  className="w-full"
                />
              )}
            </FieldBlock>
            <FieldBlock>
              <label className="px-1 text-[13px] font-medium text-text-primary">
                جلوگیری از سوءاستفاده
              </label>
              <div className="w-full rounded-xl border border-border-base bg-bg-panel px-4 py-3">
                <p className="text-sm text-text-secondary">
                  اولین معرف ثبت‌شده برای هر عضو غیرقابل تغییر است.
                </p>
              </div>
            </FieldBlock>
            <FieldBlock>
              <label className="px-1 text-[13px] font-medium text-text-primary">
                کانال اشتراک‌گذاری فعال
              </label>
              <div className="flex w-full flex-wrap gap-4 rounded-xl border border-border-base bg-bg-panel px-4 py-3">
                {SHARE_CHANNEL_OPTIONS.map((opt) => (
                  <CustomCheckbox
                    key={opt.key}
                    label={opt.label}
                    checked={form.shareChannels[opt.key]}
                    onChange={(checked) =>
                      setForm({
                        ...form,
                        shareChannels: {
                          ...form.shareChannels,
                          [opt.key]: checked,
                        },
                      })
                    }
                  />
                ))}
              </div>
            </FieldBlock>
          </>
        ) : (
          <>
            {rewardOptions.length > 0 && (
              <CustomDropdown
                label="نوع پاداش"
                required
                options={rewardOptions}
                value={form.rewardType}
                onChange={(v) => setForm({ ...form, rewardType: v })}
                placeholder="انتخاب نوع پاداش"
              />
            )}
            <InputField
              label={
                form.rewardType === "percent_discount" ||
                form.rewardType === "exclusive_percent" ||
                form.rewardType === "fixed_discount_code"
                  ? "مقدار پاداش (٪)"
                  : form.rewardType === "double_points"
                    ? "ضریب امتیاز (مثلاً ۲)"
                    : "مقدار پاداش (امتیاز)"
              }
              type="number"
              required
              value={form.rewardAmount}
              onChange={(e) =>
                setForm({ ...form, rewardAmount: e.target.value })
              }
              placeholder="مقدار پاداش"
              className="w-full"
            />
          </>
        )}

        {kind === "birthday" && (
          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              label="روز قبل از تولد"
              type="number"
              value={form.validityBeforeDays}
              onChange={(e) =>
                setForm({ ...form, validityBeforeDays: e.target.value })
              }
              placeholder="۳"
              className="w-full"
            />
            <InputField
              label="روز بعد از تولد"
              type="number"
              value={form.validityAfterDays}
              onChange={(e) =>
                setForm({ ...form, validityAfterDays: e.target.value })
              }
              placeholder="۳"
              className="w-full"
            />
          </div>
        )}

        {(kind === "welcome" || kind === "winback") && (
          <InputField
            label={
              kind === "welcome" ? "بازه اعتبار کد (روز)" : "مدت اعتبار کد تخفیف (روز)"
            }
            type="number"
            required
            value={form.validityDays}
            onChange={(e) =>
              setForm({ ...form, validityDays: e.target.value })
            }
            placeholder="۷"
            className="w-full"
          />
        )}

        {kind === "abandoned_cart" && (
          <>
            <InputField
              label="مدت اعتبار پیام (ساعت)"
              type="number"
              required
              value={form.messageValidityHours}
              onChange={(e) =>
                setForm({ ...form, messageValidityHours: e.target.value })
              }
              placeholder="۴۸"
              className="w-full"
            />
            <InputField
              label="تعداد یادآوری (حداکثر)"
              type="number"
              required
              value={form.reminderCount}
              onChange={(e) =>
                setForm({ ...form, reminderCount: e.target.value })
              }
              placeholder="۲"
              className="w-full"
            />
          </>
        )}

        {kind !== "referral" && usageOptions.length > 0 && (
          <CustomDropdown
            label="سقف استفاده"
            required
            options={usageOptions}
            value={form.usageLimit}
            onChange={(v) => setForm({ ...form, usageLimit: v })}
            placeholder="سقف استفاده"
          />
        )}

        {kind === "winback" && form.usageLimit === "once_per_period" && (
          <InputField
            label="طول بازه سقف استفاده (روز)"
            type="number"
            value={form.usagePeriodDays}
            onChange={(e) =>
              setForm({ ...form, usagePeriodDays: e.target.value })
            }
            placeholder="۹۰"
            className="w-full"
          />
        )}

        {kind === "referral" ? null : kind === "profile_completion" ? (
          <ChannelsField
            form={form}
            setForm={setForm}
            options={[
              { key: "notification", label: "نوتیفیکیشن درون‌سایتی" },
              { key: "sms", label: "پیامک" },
              { key: "email", label: "ایمیل" },
            ]}
          />
        ) : (
          <ChannelsField
            form={form}
            setForm={setForm}
            options={[
              { key: "sms", label: "پیامک" },
              { key: "email", label: "ایمیل" },
              { key: "notification", label: "نوتیفیکیشن سایت" },
            ]}
          />
        )}

        <StatusToggle
          value={form.status}
          onChange={(status) => setForm({ ...form, status })}
        />
      </div>
    </div>
  );
}
