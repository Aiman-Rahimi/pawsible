import { notFound } from "next/navigation";
import PetForm from "@/components/PetForm";
import prisma from "@/lib/prisma";
import { getT } from "@/lib/i18n/server";
import { requireStaffPage, shelterOptions } from "@/lib/staff-page";
import { isDemo } from "@/lib/demo";

export default async function EditPet({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireStaffPage(`/pets/${id}/edit`);
  const [{ t, locale }, pet] = await Promise.all([getT(), prisma.pet.findUnique({ where: { id } })]);
  if (!pet) notFound();
  return (
    <div className="wrap section-sm">
      <h1 className="h-lg" style={{ marginBottom: 24 }}>{t("form.edit_title", { name: pet.name })}</h1>
      {isDemo() && <p className="notice warn" style={{ marginBottom: 24 }}>{t("dash.demo_note")}</p>}
      <PetForm
        id={pet.id}
        shelters={await shelterOptions(locale)}
        initial={{
          name: pet.name, breed: pet.breed, species: pet.species, age: pet.age, weight: pet.weight, gender: pet.gender, color: pet.color ?? "",
          photoUrl: pet.photoUrl ?? "", description: pet.description ?? "", traits: pet.traits, locationId: pet.locationId, status: pet.status,
          vaccinated: pet.vaccinated, neutered: pet.neutered, houseTrained: pet.houseTrained, goodWithKids: pet.goodWithKids, goodWithPets: pet.goodWithPets, featured: pet.featured,
        }}
      />
    </div>
  );
}
