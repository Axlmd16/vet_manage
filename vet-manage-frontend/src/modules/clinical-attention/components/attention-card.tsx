import type { ReactNode } from 'react';

type Props = {
  id?: string;
  sectionId?: string;
  icon: ReactNode;
  title: string;
  count?: number;
  headerRight?: ReactNode;
  children: ReactNode;
};

export function AttentionCard({ id, sectionId, icon, title, count, headerRight, children }: Props) {
  return (
    <section className="ca-card" id={sectionId} aria-labelledby={id}>
      <header className="ca-card__header">
        <span className="ca-card__icon" aria-hidden="true">
          {icon}
        </span>
        <h2 id={id}>{title}</h2>
        {typeof count === 'number' ? <span className="ca-card__count vm-table__num">{count}</span> : null}
        {headerRight ? <div className="ca-card__header-right">{headerRight}</div> : null}
      </header>
      <div className="ca-card__body">{children}</div>
    </section>
  );
}
