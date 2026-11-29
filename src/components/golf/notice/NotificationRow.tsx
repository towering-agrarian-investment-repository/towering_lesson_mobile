import { ActionButton, AnimatedPressable, cn, Skeleton } from "@/design-system";
import { AppText } from "@/design-system/components/AppText";
import { useTheme } from "@/design-system/utils/theme";
import type { NotificationResponse } from "@/service/shared/notification-service";
import { formatRelativeTime } from "@/utils/relative-time";
import Bell from "lucide-react-native/icons/bell";
import BellOff from "lucide-react-native/icons/bell-off";
import X from "lucide-react-native/icons/x";
import { memo, useCallback, useLayoutEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, ScrollView, View } from "react-native";
import Swipeable, { type SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";

export function NotificationSeparator() {
    return <View className="h-px bg-border" />;
}

export function NotificationSectionHeader({ label, isFirst }: { label: string; isFirst: boolean }) {
    return (
        <View accessibilityRole="header" className={cn("bg-background pb-2", !isFirst && "pt-3")}>
            <AppText variant="subtext" color="mutedForeground" textStyle={{ fontWeight: "600" }}>
                {label}
            </AppText>
        </View>
    );
}

export function NotificationPermissionBanner({
    onOpenSettings,
    onDismiss,
}: {
    onOpenSettings: () => void;
    onDismiss: () => void;
}) {
    const { colors: uiColors } = useTheme();
    const { t } = useTranslation();
    const message = t("reminder.notificationsDenied");

    return (
        <View accessibilityRole="alert" className="mb-3 gap-2.5 rounded-xl border border-warning/30 bg-warning/10 p-3">
            <View className="flex-row items-start gap-2">
                <View className="mt-0.5">
                    <BellOff size={16} color={uiColors.warning} strokeWidth={2} />
                </View>
                <AppText variant="subtext" color="warningText" style={{ flex: 1, minWidth: 0 }}>
                    {message}
                </AppText>
                <AnimatedPressable
                    accessibilityRole="button"
                    accessibilityLabel={t("common.closeTitle", {
                        title: message,
                    })}
                    className="-mr-1 -mt-0.5 min-h-6 min-w-6 items-center justify-center"
                    hitSlop={8}
                    onPress={onDismiss}
                >
                    <X size={16} color={uiColors.mutedForeground} strokeWidth={2} />
                </AnimatedPressable>
            </View>
            <AnimatedPressable
                accessibilityRole="button"
                className="self-start rounded-md bg-warning/20 px-3 py-1.5"
                hitSlop={8}
                onPress={onOpenSettings}
            >
                <AppText variant="badge" color="warningText">
                    {t("common.openSettings")}
                </AppText>
            </AnimatedPressable>
        </View>
    );
}

export function NoticeListHeader({
    isUpdating,
    showPermissionBanner,
    onOpenSettings,
    onDismissPermissionBanner,
}: {
    isUpdating: boolean;
    showPermissionBanner: boolean;
    onOpenSettings: () => void;
    onDismissPermissionBanner: () => void;
}) {
    const { t } = useTranslation();

    if (!showPermissionBanner && !isUpdating) return null;

    return (
        <View className={isUpdating ? "pb-3" : undefined}>
            {showPermissionBanner ? (
                <NotificationPermissionBanner onOpenSettings={onOpenSettings} onDismiss={onDismissPermissionBanner} />
            ) : null}
            {isUpdating ? (
                <AppText variant="subtext" color="mutedForeground" align="right">
                    {t("notice.updating")}
                </AppText>
            ) : null}
        </View>
    );
}

function NotificationRow({
    item,
    disabled,
    isDeleting,
    onDelete,
    onPress,
    onSwipeableReset,
    onSwipeableWillOpen,
}: {
    item: NotificationResponse;
    disabled: boolean;
    isDeleting: boolean;
    onDelete: (id: number) => void;
    onPress: (item: NotificationResponse) => void;
    onSwipeableReset: (methods: SwipeableMethods) => void;
    onSwipeableWillOpen: (methods: SwipeableMethods) => void;
}) {
    const { colors } = useTheme();
    const { t, i18n } = useTranslation();
    const swipeableRef = useRef<SwipeableMethods | null>(null);
    const lastItemIdRef = useRef(item.id);
    const iconClassName = item.isRead ? "bg-muted" : "bg-primary/10";
    const iconColor = item.isRead ? colors.mutedForeground : colors.primary;

    useLayoutEffect(() => {
        if (lastItemIdRef.current !== item.id) {
            lastItemIdRef.current = item.id;
            if (swipeableRef.current) {
                onSwipeableReset(swipeableRef.current);
                swipeableRef.current.reset();
            }
        }
    }, [item.id, onSwipeableReset]);

    const handleWillOpen = useCallback(() => {
        if (swipeableRef.current) {
            onSwipeableWillOpen(swipeableRef.current);
        }
    }, [onSwipeableWillOpen]);

    const renderRightActions = useCallback(
        () => (
            <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={t("notice.delete")}
                disabled={disabled}
                className={cn("w-24 items-center justify-center bg-danger", disabled && "opacity-60")}
                onPress={() => onDelete(item.id)}
            >
                <AppText variant="label" wrap={false} color="dangerForeground">
                    {isDeleting ? t("notice.deleting") : t("notice.delete")}
                </AppText>
            </AnimatedPressable>
        ),
        [disabled, isDeleting, item.id, onDelete, t],
    );

    return (
        <Swipeable
            ref={swipeableRef}
            enabled={!disabled}
            friction={1}
            overshootLeft={false}
            overshootFriction={8}
            dragOffsetFromLeft={10}
            dragOffsetFromRight={-10}
            rightThreshold={32}
            onSwipeableWillOpen={handleWillOpen}
            renderRightActions={renderRightActions}
        >
            <View className="bg-background">
                <AnimatedPressable
                    accessibilityRole="button"
                    accessibilityLabel={item.title}
                    haptic="selection"
                    className={cn("py-3 pr-4", disabled && "opacity-60")}
                    disabled={disabled}
                    onPress={() => onPress(item)}
                >
                    <View className="flex-row items-start gap-3">
                        <View className={cn("h-10 w-10 items-center justify-center rounded-xl", iconClassName)}>
                            <Bell size={18} color={iconColor} />
                        </View>

                        <View className="min-w-0 flex-1 gap-1.5">
                            <AppText
                                variant="label"
                                className={item.isRead ? "text-foreground/75" : "text-foreground"}
                                textStyle={{ fontWeight: "600" }}
                            >
                                {item.title}
                            </AppText>

                            <AppText
                                variant="subtext"
                                className={item.isRead ? "text-foreground/70" : "text-foreground/85"}
                            >
                                {item.message}
                            </AppText>

                            <View className="flex-row items-center justify-between gap-2">
                                {!item.isRead ? (
                                    <AppText variant="caption" color="primary" wrap={false}>
                                        {t("notice.unread")}
                                    </AppText>
                                ) : (
                                    <View />
                                )}

                                <AppText variant="caption" color="mutedForeground" wrap={false}>
                                    {formatRelativeTime(item.createdAt, i18n.resolvedLanguage ?? i18n.language)}
                                </AppText>
                            </View>
                        </View>
                    </View>
                </AnimatedPressable>
            </View>
        </Swipeable>
    );
}

export const MemoNotificationRow = memo(NotificationRow);

function NotificationRowSkeleton() {
    return (
        <View className="flex-row items-start gap-3 py-3 pr-4">
            <Skeleton className="h-10 w-10 rounded-xl" />
            <View className="min-w-0 flex-1 gap-2">
                <Skeleton className="h-4 w-3/4 rounded-md" />
                <Skeleton className="h-3.5 w-full rounded-md" />
                <Skeleton className="h-3 w-24 rounded-md" />
            </View>
        </View>
    );
}

export function NotificationListSkeleton() {
    return (
        <ScrollView
            className="flex-1"
            contentInsetAdjustmentBehavior="automatic"
            showsVerticalScrollIndicator={false}
            scrollEnabled={false}
        >
            <View>
                {Array.from({ length: 6 }, (_, index) => (
                    <View key={index} className={index < 5 ? "border-b border-border" : undefined}>
                        <NotificationRowSkeleton />
                    </View>
                ))}
            </View>
        </ScrollView>
    );
}

export function NoticeListFooter({ onRetry }: { onRetry?: () => void }) {
    const { t } = useTranslation();
    const { colors } = useTheme();

    if (!onRetry) {
        return (
            <View className="py-3">
                <ActivityIndicator color={colors.primary} accessibilityLabel={t("common.loading")} />
            </View>
        );
    }

    return (
        <View className="items-center gap-3 py-5">
            <AppText variant="subtext" color="mutedForeground" align="center">
                {t("notice.failedMoreTitle")}
            </AppText>
            <ActionButton label={t("common.refreshTryAgain")} appearance="outlined" onPress={onRetry} />
        </View>
    );
}
