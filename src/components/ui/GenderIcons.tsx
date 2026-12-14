import React from 'react';

type IconProps = React.SVGProps<SVGSVGElement>;

/** Simple standing man figure (fills with currentColor). */
export const ManIcon = (props: IconProps) => (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" {...props}>
        <circle cx="12" cy="4" r="2.2" />
        <path d="M9 7h6a2 2 0 0 1 2 2v6h-1.75v7h-2.4v-6.5h-1.7V22h-2.4v-7H7V9a2 2 0 0 1 2-2z" />
    </svg>
);

/** Simple standing woman figure in a dress (fills with currentColor). */
export const WomanIcon = (props: IconProps) => (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" {...props}>
        <circle cx="12" cy="4" r="2.2" />
        <path d="M10.3 7h3.4a1.6 1.6 0 0 1 1.52 1.1L17.8 16h-2.9v6h-2.1v-6h-1.6v6H9.1v-6H6.2l2.58-7.9A1.6 1.6 0 0 1 10.3 7z" />
    </svg>
);
