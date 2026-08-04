import Link from "next/link";

interface Props {
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  activities: string[];
  tag?: string;
  gradient: string;
}

export default function LocationCard({
  slug,
  name,
  subtitle,
  description,
  activities,
  tag,
  gradient,
}: Props) {
  return (
    <div className="group relative rounded-card overflow-hidden shadow-lg hover:shadow-2xl transition-shadow duration-300 flex flex-col">
      <div className={`relative h-56 ${gradient} flex items-end p-4`}>
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
        {tag && (
          <span className="absolute top-3 right-3 bg-terracotta text-cream text-xs font-semibold px-3 py-1 rounded-full">
            {tag}
          </span>
        )}
        <div className="relative">
          <p className="text-cream/80 text-xs font-medium uppercase tracking-wider mb-1">
            {subtitle}
          </p>
          <h3 className="text-cream text-2xl font-bold">{name}</h3>
        </div>
      </div>

      <div className="bg-cream p-5 flex flex-col flex-1">
        <p className="text-ink-light text-sm leading-relaxed mb-4">{description}</p>

        <ul className="flex flex-wrap gap-2 mb-5">
          {activities.map((a) => (
            <li key={a} className="text-xs bg-cream-dark text-ink px-2 py-1 rounded-full">
              {a}
            </li>
          ))}
        </ul>

        <Link
          href={`/${slug}`}
          className="mt-auto inline-block text-center bg-terracotta hover:bg-terracotta-dark text-cream font-semibold text-sm px-5 py-2.5 rounded-full transition-colors"
        >
          {tag ? "Learn more" : "Book now"}
        </Link>
      </div>
    </div>
  );
}
