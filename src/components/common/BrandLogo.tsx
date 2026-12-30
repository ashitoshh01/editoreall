interface BrandLogoProps {
  onClick?: () => void;
  size?: 'sm' | 'md';
  inverted?: boolean;
}

export function BrandLogo({ onClick, size = 'md', inverted = false }: BrandLogoProps) {
  const iconClass = size === 'sm' ? 'h-4 w-4' : 'h-[19px] w-[19px] sm:h-[21px] sm:w-[21px]';
  const textClass =
    size === 'sm'
      ? 'text-[1.05rem] font-bold tracking-[-0.035em]'
      : 'text-[1.22rem] sm:text-[1.35rem] font-bold tracking-[-0.04em]';

  const content = (
    <>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={`${iconClass} shrink-0`}
      >
        <path
          d="M9.5 3L4.5 21"
          stroke="#FE2806"
          strokeWidth="3.2"
          strokeLinecap="butt"
          className="logo-slash logo-slash-1"
        />
        <path
          d="M18 3L13 21"
          stroke="#FE2806"
          strokeWidth="3.2"
          strokeLinecap="butt"
          className="logo-slash logo-slash-2"
        />
      </svg>
      <span className={`${textClass} leading-none ${inverted ? 'text-white' : 'text-[#080808]'}`}>
        editoreall
      </span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group inline-flex items-center gap-1.5 cursor-pointer bg-transparent border-0 p-0 focus-visible:outline-offset-4"
        aria-label="Editoreall — back to top"
      >
        {content}
      </button>
    );
  }

  return <span className="group inline-flex items-center gap-1.5">{content}</span>;
}
