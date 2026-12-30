import type {ReactNode} from 'react';

interface Props {
	path: string;
	title?: string;
	description?: string;
	featuredImage?: string;
	children?: ReactNode;
}

const DEFAULT_TITLE = 'ScrambleCam';
const DEFAULT_DESCRIPTION = 'A 3×3 speedcubing timer with camera recording, move reconstruction, and solve analysis.';

export default function Header(props: Props) {
	const url = process.env.BASE_URI + props.path;
	const description = props.description || DEFAULT_DESCRIPTION;
	const title = props.title || DEFAULT_TITLE;

	return (
		<>
			<title>{title}</title>
			<meta name="description" content={description} />
			<meta name="twitter:title" content={title} />
			<meta name="twitter:description" content={description} />
			<meta name="twitter:url" content={url} />
			<meta name="twitter:card" content={props.featuredImage ? 'summary_large_image' : 'summary'} />
			<meta property="og:title" content={title} />
			<meta property="og:description" content={description} />
			<meta property="og:url" content={url} />
			{props.featuredImage && (
				<>
					<meta name="twitter:image" content={props.featuredImage} />
					<meta property="og:image" content={props.featuredImage} />
					<meta property="og:image:secure_url" content={props.featuredImage} />
				</>
			)}
			{props.children}
		</>
	);
}
