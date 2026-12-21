import Svg, { Path, Rect, Circle } from 'react-native-svg'
import { authColors as c } from '../theme'

export type AuthIconName =
    | 'wallet'
    | 'card'
    | 'lock'
    | 'mail'
    | 'eye'
    | 'eye-off'
    | 'back'
    | 'close'
    | 'sparkle'
    | 'face-id'
    | 'user'
    | 'check'
export default function AuthIcon({
    name,
    size = 22,
    color = c.muted,
}: {
    name: AuthIconName
    size?: number
    color?: string
}) {
    return (
        <Svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
            accessible={false}
        >
            {name === 'sparkle' ? (
                <Path
                    d="M12 1C10.8 7.5 7.5 10.8 1 12c6.5 1.2 9.8 4.5 11 11 1.2-6.5 4.5-9.8 11-11C16.5 10.8 13.2 7.5 12 1Z"
                    fill={color}
                    stroke="none"
                />
            ) : null}
            {name === 'back' ? <Path d="m14 6-6 6 6 6" /> : null}
            {name === 'close' ? <Path d="M6 6l12 12M18 6 6 18" /> : null}
            {name === 'face-id' ? (
                <Path d="M3 7.5V5a2 2 0 0 1 2-2h2.5M16.5 3H19a2 2 0 0 1 2 2v2.5M21 16.5V19a2 2 0 0 1-2 2h-2.5M7.5 21H5a2 2 0 0 1-2-2v-2.5M8.5 8.5v1.8M15.5 8.5v1.8M12 8.5v4a1 1 0 0 1-1 1M8.7 16a4.8 4.8 0 0 0 6.6 0" />
            ) : null}
            {name === 'user' ? (
                <>
                    <Circle cx="12" cy="7" r="4" />
                    <Path d="M5 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2" />
                </>
            ) : null}
            {name === 'check' ? (
                <Path d="m5 12 5 5 9-10" strokeWidth={2.5} />
            ) : null}
            {name === 'mail' ? (
                <>
                    <Rect x="2" y="4" width="20" height="16" rx="2" />
                    <Path d="m3 6 9 6 9-6" />
                </>
            ) : null}
            {name === 'lock' ? (
                <>
                    <Rect x="3" y="10" width="18" height="12" rx="2" />
                    <Path d="M7 10V6a5 5 0 0 1 10 0v4" />
                </>
            ) : null}
            {name === 'card' ? (
                <>
                    <Rect x="2" y="5" width="20" height="14" rx="1" />
                    <Path d="M2 9h20" />
                </>
            ) : null}
            {name === 'wallet' ? (
                <>
                    <Rect x="4" y="5" width="17" height="16" rx="2" />
                    <Path d="M4 8V4a1 1 0 0 1 1-1h12" />
                    <Circle cx="17" cy="13" r=".8" fill={color} />
                </>
            ) : null}
            {name === 'eye' || name === 'eye-off' ? (
                <>
                    <Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                    <Circle cx="12" cy="12" r="3" />
                    {name === 'eye-off' ? <Path d="m3 3 18 18" /> : null}
                </>
            ) : null}
        </Svg>
    )
}
