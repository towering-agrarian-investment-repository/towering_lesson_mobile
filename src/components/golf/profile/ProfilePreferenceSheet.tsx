import { AppText } from "@/design-system/components/AppText";
import { PendingBottomSheet } from "@/design-system/components/PendingBottomSheet";
import { ActionButton, ListRow, useTheme } from "@/design-system";
import { cn } from "@/design-system/utils/cn";
import { getThemeColors } from "@/design-system/utils/theme";
import { resolveLanguage, setAppLanguage } from "@/i18n";
import { RNHostView } from "@expo/ui";
import Check from "lucide-react-native/icons/check";
import Moon from "lucide-react-native/icons/moon";
import Smartphone from "lucide-react-native/icons/smartphone";
import Sun from "lucide-react-native/icons/sun";
import { type ReactNode, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, ScrollView, View, useWindowDimensions } from "react-native";
import { PROFILE_LANGUAGES } from "./ProfileRows";

type ProfilePreferenceOption<T extends string> = {
    value: T;
    label: string;
    description?: string;
    icon: ReactNode;
};

type PreferenceSheetProps = { isPresented: boolean; onDismiss: () => void };

export function ProfilePreferenceSheet<T extends string>({
    isPresented,
    onDismiss,
    title,
    description,
    value,
    options,
    disabled,
    onChange,
}: {
    title: string;
    description: string;
    value: T;
    options: ProfilePreferenceOption<T>[];
    disabled: boolean;
    onChange: (value: T) => void | Promise<void>;
} & PreferenceSheetProps) {
    const { colors } = useTheme();
    const { t } = useTranslation();
    const { height } = useWindowDimensions();
    const [pendingValue, setPendingValue] = useState<T | null>(null);
    const [saveError, setSaveError] = useState<string | null>(null);
    const selectionLocked = useRef(false);
    const pending = pendingValue !== null;
    const close = () => {
        if (selectionLocked.current) return;
        setSaveError(null);
        onDismiss();
    };

    const select = async (nextValue: T) => {
        if (disabled || selectionLocked.current) return;
        selectionLocked.current = true;
        setSaveError(null);
        setPendingValue(nextValue);
        try {
            await onChange(nextValue);
            onDismiss();
        } catch {
            setSaveError(t("common.requestError"));
        } finally {
            selectionLocked.current = false;
            setPendingValue(null);
        }
    };

    return (
        <PendingBottomSheet
            isPresented={isPresented}
            onDismiss={close}
            dismissDisabled={pending}
            containerColor={colors.card}
            contentColor={colors.foreground}
            contentPadding={{ top: 20, bottom: 32, left: 24, right: 24 }}
        >
            <RNHostView matchContents={{ vertical: true }}>
                <View className="gap-4">
                    <View className="gap-1">
                        <AppText variant="h3">{title}</AppText>
                        <AppText variant="body" color="mutedForeground">
                            {description}
                        </AppText>
                    </View>
                    <ScrollView style={{ maxHeight: Math.max(96, height - 240) }} contentContainerStyle={{ gap: 12 }}>
                        {options.map((option) => (
                            <ListRow
                                key={option.value}
                                title={option.label}
                                subtitle={option.description}
                                titleStyle={{ fontWeight: "600" }}
                                leading={
                                    <View className="h-11 w-11 items-center justify-center rounded-full bg-muted">
                                        {option.icon}
                                    </View>
                                }
                                trailing={
                                    option.value === pendingValue ? (
                                        <ActivityIndicator color={colors.primary} />
                                    ) : option.value === value ? (
                                        <Check size={20} color={colors.primary} strokeWidth={2.5} />
                                    ) : undefined
                                }
                                showChevron={false}
                                className={cn(
                                    "gap-3",
                                    option.value === value
                                        ? "border-primary bg-primary/10"
                                        : "border-border bg-surface",
                                )}
                                accessibilityState={{
                                    selected: option.value === value,
                                    disabled: disabled || pending,
                                    busy: option.value === pendingValue,
                                }}
                                disabled={disabled || pending}
                                onPress={() => {
                                    void select(option.value);
                                }}
                            />
                        ))}
                    </ScrollView>
                    {saveError ? (
                        <AppText variant="subtext" color="danger" align="center">
                            {saveError}
                        </AppText>
                    ) : null}
                    <ActionButton
                        label={t("common.cancel")}
                        appearance="text"
                        disabled={pending}
                        haptic="selection"
                        onPress={close}
                    />
                </View>
            </RNHostView>
        </PendingBottomSheet>
    );
}

export function ThemePreferenceSheet(props: PreferenceSheetProps) {
    const { t } = useTranslation();
    const { colors, preference, isReady, setPreference } = useTheme();

    return (
        <ProfilePreferenceSheet
            {...props}
            title={t("profile.appearance")}
            description={t("profile.appearanceDescription")}
            value={preference}
            disabled={!isReady}
            onChange={setPreference}
            options={[
                {
                    value: "system",
                    label: t("profile.system"),
                    description: t("profile.followDeviceSetting"),
                    icon: <Smartphone size={22} color={colors.foreground} />,
                },
                {
                    value: "light",
                    label: t("profile.light"),
                    description: t("profile.useLightAppearance"),
                    icon: <Sun size={22} color={colors.foreground} />,
                },
                {
                    value: "dark",
                    label: t("profile.dark"),
                    description: t("profile.useDarkAppearance"),
                    icon: <Moon size={22} color={colors.foreground} />,
                },
            ]}
        />
    );
}

export function PrimaryColorPreferenceSheet(props: PreferenceSheetProps) {
    const { t } = useTranslation();
    const { primaryColorPreference, isReady, setPrimaryColorPreference } = useTheme();

    return (
        <ProfilePreferenceSheet
            {...props}
            title={t("profile.primaryColorLabel")}
            description={t("profile.primaryColorDescriptionLabel")}
            value={primaryColorPreference}
            disabled={!isReady}
            onChange={setPrimaryColorPreference}
            options={(["blue", "green"] as const).map((value) => ({
                value,
                label: t(value === "blue" ? "profile.bluePrimaryColorLabel" : "profile.greenPrimaryColorLabel"),
                icon: (
                    <View
                        className="h-6 w-6 rounded-full"
                        style={{ backgroundColor: getThemeColors("light", value).primary }}
                    />
                ),
            }))}
        />
    );
}

export function LanguagePreferenceSheet(props: PreferenceSheetProps) {
    const { t, i18n } = useTranslation();

    return (
        <ProfilePreferenceSheet
            {...props}
            title={t("profile.language")}
            description={t("profile.languageDescription")}
            value={resolveLanguage(i18n.resolvedLanguage ?? i18n.language)}
            disabled={false}
            onChange={setAppLanguage}
            options={PROFILE_LANGUAGES.map((language) => ({
                value: language.value,
                label: t(`profile.${language.label}`),
                description: t(`profile.${language.description}`),
                icon: (
                    <AppText variant="h2" wrap={false}>
                        {language.flag}
                    </AppText>
                ),
            }))}
        />
    );
}
