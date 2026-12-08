import Svg, { Ellipse, Path } from 'react-native-svg';

const BODY = 'M112 456V232a144 144 0 0 1 288 0v224l-48-32-48 32-48-32-48 32-48-32Z';
const EYES =
  'M186 232a22 30 0 1 0 44 0a22 30 0 1 0-44 0ZM282 232a22 30 0 1 0 44 0a22 30 0 1 0-44 0Z';

type GhostIconProps = {
  size: number;
  color: string;
  on: boolean;
};

export function GhostIcon({ size, color, on }: GhostIconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      testID={on ? 'ghost-icon-on' : 'ghost-icon-off'}
    >
      {on ? (
        <Path d={`${BODY}${EYES}`} fill={color} fillRule="evenodd" />
      ) : (
        <>
          <Path
            d={BODY}
            fill="none"
            stroke={color}
            strokeWidth={32}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <Ellipse cx={208} cy={232} rx={22} ry={30} fill={color} />
          <Ellipse cx={304} cy={232} rx={22} ry={30} fill={color} />
        </>
      )}
    </Svg>
  );
}
