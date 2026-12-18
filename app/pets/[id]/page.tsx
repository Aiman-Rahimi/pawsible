import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, MapPin, X } from "lucide-react";
import PetGallery from "@/components/PetGallery";
import PetCard from "@/components/PetCard";
import HeartButton from "@/components/HeartButton";
import StaffPetActions from "@/components/StaffPetActions";
import FamilyUpdateForm from "@/components/FamilyUpdates";
import prisma from "@/lib/prisma";
import { getT } from "@/lib/i18n/server";
import { getViewer, isStaff } from "@/lib/session";
import { savedPetIds } from "@/lib/queries";
import { petCardSelect } from "@/lib/pets";
import { placeName, formatAge, formatDate, formatWeight } from "@/lib/format";
import { publicName } from "@/lib/points";

type Props = { params: Promise<{ id: string }> };

const getPet = (id: string) =>
  prisma.pet.findUnique({
    where: { id },
    include: {
      location: true,
      reviews: { orderBy: { createdAt: "desc" }, select: { id: true, comment: true, createdAt: true, userId: true, user: { select: { name: true } } } },
    },
  });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const pet = await getPet((await params).id);
  if (!pet) return {};
  return { title: `${pet.name}, ${pet.breed}`, description: pet.description?.slice(0, 160), openGraph: { images: pet.photoUrl ? [pet.photoUrl] : [] } };
}

export default async function PetPage({ params }: Props) {
  const { id } = await params;
  const [{ t, locale }, viewer, pet] = await Promise.all([getT(), getViewer(), getPet(id)]);
  if (!pet) notFound();

  const [saved, mine, similar] = await Promise.all([
    savedPetIds(viewer?.id),
    viewer ? prisma.adoptionRequest.findFirst({ where: { userId: viewer.id, petId: pet.id }, orderBy: { requestDate: "desc" } }) : null,
    prisma.pet.findMany({
      where: { id: { not: pet.id }, species: pet.species, status: "AVAILABLE" },
      orderBy: [{ createdAt: "desc" }],
      take: 12,
      select: petCardSelect,
    }),
  ]);
  // Same country first, then the rest.
  const nearby = [...similar].sort((a, b) => Number(b.location?.country === pet.location?.country) - Number(a.location?.country === pet.location?.country)).slice(0, 4);
  const staff = isStaff(viewer);
  const open = mine && (mine.status === "PENDING" || mine.status === "APPROVED");
  const iAdopted = mine?.status === "APPROVED";
  const posted = pet.reviews.some((r) => r.userId === viewer?.id);
  const photos = pet.photos.length ? pet.photos : pet.photoUrl ? [pet.photoUrl] : [];
  const yesNo = (v: boolean, yes: string, no: string) => (
    <li>
      {v ? <Check size={20} color="var(--ok)" aria-hidden /> : <X size={20} color="var(--muted)" aria-hidden />}
      <span>{v ? t(yes) : t(no)}</span>
    </li>
  );

  return (
    <div className="wrap section-sm">
      <nav className="small muted" aria-label={t("pet.breadcrumb")} style={{ marginBottom: 20 }}>
        <Link href="/pets" className="link">{t("browse.title")}</Link> / <Link href={`/pets?species=${encodeURIComponent(pet.species)}`} className="link">{t(`species.${pet.species}.plural`)}</Link> / {pet.name}
      </nav>
      <div className="pet-layout">
        <div>
          <PetGallery photos={photos} alt={t("pet.photo_alt", { name: pet.name, breed: pet.breed })} />
          <section style={{ marginTop: 40 }}>
            <h2 className="h-md">{t("pet.about", { name: pet.name })}</h2>
            <p style={{ marginTop: 12, fontSize: 18, whiteSpace: "pre-line" }}>{pet.description}</p>
            {pet.traits.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
                {pet.traits.map((tr) => <span key={tr} className="chip">{t(`trait.${tr}`) === `trait.${tr}` ? tr : t(`trait.${tr}`)}</span>)}
              </div>
            )}
          </section>
          <section style={{ marginTop: 40, display: "grid", gap: 28 }} className="md:grid-cols-2">
            <div>
              <h3 className="h-sm" style={{ marginBottom: 14 }}>{t("pet.good_with")}</h3>
              <ul className="tick-list">
                {yesNo(pet.goodWithKids, "pet.kids_yes", "pet.kids_no")}
                {yesNo(pet.goodWithPets, "pet.pets_yes", "pet.pets_no")}
              </ul>
            </div>
            <div>
              <h3 className="h-sm" style={{ marginBottom: 14 }}>{t("pet.health")}</h3>
              <ul className="tick-list">
                {yesNo(pet.vaccinated, "pet.vaccinated", "pet.not_vaccinated")}
                {yesNo(pet.neutered, "pet.neutered", "pet.not_neutered")}
                {yesNo(pet.houseTrained, "pet.trained", "pet.not_trained")}
              </ul>
            </div>
          </section>
          {(pet.status === "ADOPTED" || pet.reviews.length > 0) && (
            <section style={{ marginTop: 48 }}>
              <h2 className="h-md">{t("updates.title")}</h2>
              <div className="stack" style={{ marginTop: 16 }}>
                {pet.reviews.map((r) => (
                  <blockquote key={r.id} style={{ margin: 0, borderLeft: "3px solid var(--pink-deep)", paddingLeft: 16 }}>
                    <p style={{ fontSize: 18 }}>{r.comment}</p>
                    <footer className="small muted" style={{ marginTop: 6 }}>{publicName(r.user.name)} · {formatDate(r.createdAt, locale)}</footer>
                  </blockquote>
                ))}
                {!pet.reviews.length && <p className="muted">{t("updates.none")}</p>}
                {iAdopted && !posted && <FamilyUpdateForm petId={pet.id} petName={pet.name} />}
              </div>
            </section>
          )}
        </div>

        <aside className="pet-aside stack">
          <div className="row-between" style={{ alignItems: "start" }}>
            <div>
              {pet.status !== "AVAILABLE" && <span className={`chip ${pet.status === "ADOPTED" ? "good" : "warn"}`} style={{ marginBottom: 10 }}>{t(`status.${pet.status}`)}</span>}
              <h1 className="h-lg">{pet.name}</h1>
              <p className="muted" style={{ marginTop: 6, fontSize: 18 }}>{pet.breed}</p>
            </div>
            <HeartButton petId={pet.id} petName={pet.name} saved={saved.has(pet.id)} className="heart" />
          </div>
          <dl className="facts">
            <div><dt>{t("pet.age")}</dt><dd>{formatAge(pet.age, t)}</dd></div>
            <div><dt>{t("pet.sex")}</dt><dd>{t(`gender.${pet.gender}`)}</dd></div>
            <div><dt>{t("pet.weight")}</dt><dd>{formatWeight(pet.weight, locale) ?? "-"}</dd></div>
            <div><dt>{t("pet.colour")}</dt><dd>{pet.color ?? "-"}</dd></div>
          </dl>

          {pet.status === "AVAILABLE" && !staff && !open && (
            <Link href={viewer ? `/pets/${pet.id}/apply` : `/auth/login?next=/pets/${pet.id}/apply`} className="btn btn-primary btn-block" style={{ height: 56, fontSize: 17 }}>
              {t("pet.apply", { name: pet.name })}
            </Link>
          )}
          {open && (
            <div className={`notice ${iAdopted ? "ok" : ""}`}>
              {t(iAdopted ? "pet.you_adopted" : "pet.you_applied", { date: formatDate(mine!.requestDate, locale) })}{" "}
              <Link href="/adoption/mine" className="link">{t("pet.view_application")}</Link>
            </div>
          )}
          {pet.status === "PENDING" && !open && <div className="notice warn">{t("pet.on_hold_note")}</div>}
          {pet.status === "ADOPTED" && !iAdopted && <div className="notice">{t("pet.adopted_note", { name: pet.name })}</div>}

          {pet.location && (
            <Link href={`/shelters/${pet.location.slug}`} className="panel" style={{ display: "block", textDecoration: "none" }}>
              <p className="tiny muted">{t("pet.cared_for_by")}</p>
              <p style={{ fontWeight: 700, marginTop: 2 }}>{pet.location.name}</p>
              <p className="small" style={{ display: "flex", gap: 4, alignItems: "center", marginTop: 4 }}>
                <MapPin size={14} aria-hidden />{placeName(pet.location.city, pet.location.country, locale)}
              </p>
            </Link>
          )}

          {pet.status === "AVAILABLE" && (
            <div>
              <h2 className="h-sm" style={{ marginBottom: 6 }}>{t("pet.steps_title")}</h2>
              <ol className="steps">
                {[1, 2, 3].map((n) => <li key={n}><span><b>{t(`pet.step${n}.title`)}</b><br /><span className="small muted">{t(`pet.step${n}.body`)}</span></span></li>)}
              </ol>
            </div>
          )}
          <p className="tiny muted">{t("pet.listed", { date: formatDate(pet.createdAt, locale) })}</p>
          {staff && <StaffPetActions petId={pet.id} status={pet.status} canDelete={viewer?.role === "ADMIN"} />}
        </aside>
      </div>

      {nearby.length > 0 && (
        <section style={{ marginTop: 72 }}>
          <div className="row-between" style={{ marginBottom: 24 }}>
            <h2 className="h-md">{t("pet.similar", { species: t(`species.${pet.species}.plural`).toLowerCase() })}</h2>
            <Link href={`/pets?species=${encodeURIComponent(pet.species)}`} className="link">{t("pet.see_more")}</Link>
          </div>
          <div className="grid-pets four">
            {nearby.map((p) => <PetCard key={p.id} pet={p} saved={saved.has(p.id)} t={t} locale={locale} />)}
          </div>
        </section>
      )}
    </div>
  );
}
