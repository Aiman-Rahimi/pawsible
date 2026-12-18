import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import HeartButton from "@/components/HeartButton";
import { formatAge, placeName } from "@/lib/format";
import type { Locale, T } from "@/lib/i18n";
import type { PetCardData } from "@/lib/pets";

const NEW_FOR = 3 * 86_400_000;

export default function PetCard({ pet, saved, t, locale, priority, showNew = true, now = Date.now() }: { pet: PetCardData; saved: boolean; t: T; locale: Locale; priority?: boolean; showNew?: boolean; now?: number }) {
  const isNew = showNew && pet.status === "AVAILABLE" && now - new Date(pet.createdAt).getTime() < NEW_FOR;
  return (
    <article style={{ position: "relative" }}>
      <Link href={`/pets/${pet.id}`} className="pet-card">
        <div className="ph">
          {pet.photoUrl ? (
            <Image src={pet.photoUrl} alt={t("pet.photo_alt", { name: pet.name, breed: pet.breed })} fill sizes="(min-width: 1200px) 300px, (min-width: 768px) 33vw, 50vw" priority={priority} />
          ) : null}
          {pet.status === "PENDING" && <span className="status hold">{t("status.PENDING")}</span>}
          {pet.status === "ADOPTED" && <span className="status adopted">{t("status.ADOPTED")}</span>}
          {isNew && <span className="status new">{t("pet.new")}</span>}
          <span className="pet-hover" aria-hidden>
            {pet.traits.slice(0, 3).map((tr) => (
              <span key={tr} className="chip">{t(`trait.${tr}`) === `trait.${tr}` ? tr : t(`trait.${tr}`)}</span>
            ))}
            <span className="pet-meet">{t("deck.meet", { name: pet.name })} <ArrowRight size={16} /></span>
          </span>
        </div>
        <h3 className="name">{pet.name}</h3>
        <p className="meta">
          {formatAge(pet.age, t)} · {t(`gender.${pet.gender}`)} · {pet.breed}
        </p>
        {pet.location && (
          <p className="where">
            <MapPin size={14} aria-hidden />
            {placeName(pet.location.city, pet.location.country, locale)}
          </p>
        )}
      </Link>
      <HeartButton petId={pet.id} petName={pet.name} saved={saved} />
    </article>
  );
}
