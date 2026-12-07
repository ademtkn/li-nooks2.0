/** Canlı sitedeki ikon çizimleri. Hepsi dekoratiftir; anlam yanındaki metindedir. */
import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, viewBox = "0 0 24 24", ...props }: IconProps) {
  return (
    <svg viewBox={viewBox} fill="currentColor" aria-hidden="true" focusable="false" {...props}>
      {children}
    </svg>
  );
}

export const DownloadIcon = (props: IconProps) => (
  <Icon fill="none" stroke="currentColor" strokeWidth={2.5} {...props}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7,10 12,15 17,10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </Icon>
);

export const CheckIcon = (props: IconProps) => (
  <Icon viewBox="0 0 20 20" {...props}>
    <circle cx="10" cy="10" r="10" className="fill-ln-green" />
    <path
      d="M5.5 10.5l3 3 6-6.5"
      fill="none"
      stroke="#fff"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Icon>
);

export const CrossIcon = (props: IconProps) => (
  <Icon viewBox="0 0 20 20" {...props}>
    <circle cx="10" cy="10" r="10" className="fill-ln-card-edge" />
    <path d="M6.5 6.5l7 7M13.5 6.5l-7 7" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
  </Icon>
);

export const StarIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.1 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" />
  </Icon>
);
export const HeartIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.8-8 11-8 11z" />
  </Icon>
);
export const BookIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zm4 2v2h8V7z" />
  </Icon>
);
export const LeafIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M20 4C10 4 5 9 5 15c0 1.5.4 2.8 1 4 1-5 4-8 8-10-3 3-5 6-5.5 10.5C15 19 20 14 20 4z" />
  </Icon>
);
export const MoonIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z" />
  </Icon>
);

export const MailIcon = (props: IconProps) => (
  <Icon viewBox="0 0 20 20" {...props}>
    <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
    <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
  </Icon>
);
export const PinIcon = (props: IconProps) => (
  <Icon viewBox="0 0 20 20" {...props}>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
    />
  </Icon>
);
export const ClockIcon = (props: IconProps) => (
  <Icon viewBox="0 0 20 20" {...props}>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
    />
  </Icon>
);

export const UserIcon = (props: IconProps) => (
  <Icon fill="none" stroke="currentColor" strokeWidth={2} {...props}>
    <circle cx="12" cy="8" r="4" />
    <path d="M5 21v-1a5 5 0 015-5h4a5 5 0 015 5v1" />
  </Icon>
);
export const LockIcon = (props: IconProps) => (
  <Icon fill="none" stroke="currentColor" strokeWidth={2} {...props}>
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 018 0v4" />
  </Icon>
);
export const EyeIcon = (props: IconProps) => (
  <Icon fill="none" stroke="currentColor" strokeWidth={2} {...props}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);
export const ArrowLeftIcon = (props: IconProps) => (
  <Icon fill="none" stroke="currentColor" strokeWidth={2.5} {...props}>
    <path d="M19 12H5M11 18l-6-6 6-6" />
  </Icon>
);
export const SchoolIcon = (props: IconProps) => (
  <Icon fill="none" stroke="currentColor" strokeWidth={2} {...props}>
    <path d="M3 21h18M5 21V9l7-5 7 5v12M10 21v-5h4v5" />
    <circle cx="12" cy="11" r="1.5" />
  </Icon>
);

export const FacebookIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </Icon>
);
export const InstagramIcon = (props: IconProps) => (
  <Icon fill="none" stroke="currentColor" strokeWidth={2} {...props}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
  </Icon>
);
export const YoutubeIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </Icon>
);
