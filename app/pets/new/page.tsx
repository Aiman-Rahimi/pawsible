import PetForm from "@/components/PetForm";
import { getT } from "@/lib/i18n/server";
import { requireStaffPage, shelterOptions } from "@/lib/staff-page";
import { isDemo } from "@/lib/demo";

export default async function NewPet() {
  await requireStaffPage("/pets/new");
  const { t, locale } = await getT();
  return (
    <div className="wrap section-sm">
      <h1 className="h-lg" style={{ marginBottom: 24 }}>{t("form.new_title")}</h1>
      {isDemo() && <p className="notice warn" style={{ marginBottom: 24 }}>{t("dash.demo_note")}</p>}
      <PetForm shelters={await shelterOptions(locale)} />
    </div>
  );
}
