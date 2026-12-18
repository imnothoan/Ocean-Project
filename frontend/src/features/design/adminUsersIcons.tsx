import Svg, { Path } from 'react-native-svg';

// Icons of the admin user screens that CommunityKit's Mark set lacks, drawn the same way as Mark
// (CommunityKit.tsx): 24×24 viewBox, stroke 1.8, round caps and joins, no fill. Use Mark for
// check, close, clock and people.
//   lock, unlock   drawn here (Q agreed: the repo has no padlock)
//   calendar, mail copied from VolunteerLists.tsx q35Icons, which that file keeps private
const paths = {
  lock: 'M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1ZM8 11V7a4 4 0 0 1 8 0v4',
  unlock: 'M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1ZM8 11V7a4 4 0 0 1 7.75-1.4',
  calendar: 'M4 6.5h16V20H4zM4 10.5h16M8 3.5v4M16 3.5v4',
  mail: 'M3.5 6h17v12h-17zM3.5 6.5l8.5 6.5 8.5-6.5',
};

export type AdminIconName = keyof typeof paths;

export function AdminIcon({ name, size = 22, color }: { name: AdminIconName; size?: number; color: string }) {
  return (
    <Svg accessible={false} width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
