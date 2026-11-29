import { AnimatedPressable, Badge, ListRow } from "@/design-system";
import { AppText } from "@/design-system/components/AppText";
import { useTheme } from "@/design-system/utils/theme";
import { formatType } from "@/utils/format-enum";
import { Image } from "expo-image";
import { Link, type Href } from "expo-router";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import type { LucideIcon } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

export const PROFILE_LANGUAGES = [
    {
        value: "en",
        label: "english",
        description: "useEnglishLanguage",
        flag: "\u{1F1EC}\u{1F1E7}",
    },
    {
        value: "ko",
        label: "korean",
        description: "useKoreanLanguage",
        flag: "\u{1F1F0}\u{1F1F7}",
    },
    {
        value: "ja",
        label: "japanese",
        description: "useJapaneseLanguage",
        flag: "\u{1F1EF}\u{1F1F5}",
    },
    {
        value: "zh",
        label: "chinese",
        description: "useChineseLanguage",
        flag: "\u{1F1E8}\u{1F1F3}",
    },
    {
        value: "km",
        label: "khmer",
        description: "useKhmerLanguage",
        flag: "\u{1F1F0}\u{1F1ED}",
    },
] as const;

export function ProfileHeader({
    name,
    checkinNumber,
    imageUrl,
    onImagePress,
}: {
    name?: string | null;
    checkinNumber?: string | null;
    imageUrl?: string | null;
    onImagePress: () => void;
}) {
    const { t } = useTranslation();

    return (
        <View className="flex-row items-center gap-4">
            {imageUrl ? (
                <AnimatedPressable
                    accessibilityRole="button"
                    accessibilityLabel={t("profile.viewProfilePhoto")}
                    className="rounded-full"
                    haptic="selection"
                    onPress={onImagePress}
                >
                    <ProfileAvatar name={name} imageUrl={imageUrl} size="large" />
                </AnimatedPressable>
            ) : (
                <ProfileAvatar name={name} size="large" />
            )}

            <View className="min-w-0 flex-1 gap-1">
                <AppText variant="h2" numberOfLines={2}>
                    {name || "-"}
                </AppText>

                <AppText variant="subtext" color="mutedForeground" numberOfLines={2} tabular>
                    {`${t("profile.checkInNo")}: ${checkinNumber || "-"}`}
                </AppText>
            </View>
        </View>
    );
}

function ProfileAvatar({
    name,
    imageUrl,
    size = "small",
}: {
    name?: string | null;
    imageUrl?: string | null;
    size?: "small" | "large";
}) {
    const reducedMotion = useReducedMotion();
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    const dimensionClassName = size === "large" ? "h-20 w-20" : "h-12 w-12";
    const textVariant = size === "large" ? "h1" : "h3";

    if (imageUrl && failedUrl !== imageUrl) {
        return (
            <View className={`${dimensionClassName} shrink-0 overflow-hidden rounded-full bg-muted`}>
                <Image
                    source={{ uri: imageUrl }}
                    cachePolicy="memory-disk"
                    recyclingKey={imageUrl}
                    transition={reducedMotion ? 0 : 150}
                    style={{ width: "100%", height: "100%" }}
                    contentFit="cover"
                    onError={() => setFailedUrl(imageUrl)}
                />
            </View>
        );
    }

    return (
        <View className={`${dimensionClassName} shrink-0 items-center justify-center rounded-full bg-primary`}>
            <AppText variant={textVariant} color="primaryForeground" wrap={false} textStyle={{ fontWeight: "700" }}>
                {name?.charAt(0).toUpperCase() || "?"}
            </AppText>
        </View>
    );
}

export function InfoRow({
    label,
    value,
    icon: Icon,
}: {
    label: string;
    value: string | null | undefined;
    icon: LucideIcon;
}) {
    const { colors } = useTheme();
    if (!value) {
        return null;
    }

    return (
        <View className="min-h-14 flex-row items-center gap-3 px-4 py-3">
            <Icon size={20} color={colors.mutedForeground} />
            <AppText variant="subtext" color="mutedForeground" className="min-w-0 flex-1">
                {label}
            </AppText>

            <AppText variant="body" align="right" className="max-w-[55%]" textStyle={{ fontWeight: "600" }} selectable>
                {value}
            </AppText>
        </View>
    );
}

export function ParentRow({
    name,
    role,
    phoneNumber,
    imageUrl,
}: {
    name: string;
    role?: string | null;
    phoneNumber?: string | null;
    imageUrl?: string | null;
}) {
    const { t } = useTranslation();

    return (
        <View className="min-h-16 flex-row items-center gap-3 px-4 py-2">
            <ProfileAvatar name={name} imageUrl={imageUrl} />

            <View className="min-w-0 flex-1 flex-col gap-1">
                <AppText variant="body" numberOfLines={2} textStyle={{ fontWeight: "600" }}>
                    {name}
                </AppText>

                {phoneNumber ? (
                    <AppText variant="subtext" color="mutedForeground" tabular>
                        {phoneNumber}
                    </AppText>
                ) : null}
            </View>
            {role ? <Badge label={formatType(role, t)} size="sm" className="max-w-[38%]" /> : null}
        </View>
    );
}

export function LinkRow({
    label,
    href,
    count,
    icon: Icon,
}: {
    label: string;
    href: Href;
    count?: number;
    icon: LucideIcon;
}) {
    const { colors } = useTheme();
    return (
        <Link href={href} asChild>
            <ListRow
                title={label}
                accessibilityLabel={!count ? label : `${label}, ${count}`}
                leading={<Icon size={20} color={colors.mutedForeground} />}
                titleStyle={{ fontWeight: "500" }}
                showChevron={false}
                trailing={
                    <View className="min-h-8 flex-row items-center gap-2">
                        {count ? (
                            <View className="min-h-6 min-w-6 items-center justify-center rounded-full bg-muted px-1.5 py-0.5">
                                <AppText variant="badge" color="mutedForeground" align="center" wrap={false} tabular>
                                    {count > 99 ? "99+" : String(count)}
                                </AppText>
                            </View>
                        ) : null}
                        <ChevronRight size={18} color={colors.mutedForeground} />
                    </View>
                }
                className="min-h-14 rounded-none border-0 bg-transparent py-3"
            />
        </Link>
    );
}
