import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, ScrollView, type StyleProp, type ViewStyle } from "react-native";
import { CompactEmptyState } from "./CompactEmptyState";

// Full-screen empty and error states share the compact, card-less layout used
// by in-list states so loading, empty, and failure surfaces look identical.
const FULL_SCREEN_STATE_CLASSNAME = "grow justify-center";

type StateProps = {
    title: string;
    message?: string;
    actionLabel?: string;
    onAction?: () => void;
    actionPending?: boolean;
};

export function ErrorState({ title, message, actionLabel, onAction, actionPending = false }: StateProps) {
    const { t } = useTranslation();

    return (
        <CompactEmptyState
            title={title}
            message={message}
            tone="danger"
            actionLabel={actionPending ? t("common.refreshing") : actionLabel}
            actionPending={actionPending}
            onAction={onAction}
            className={FULL_SCREEN_STATE_CLASSNAME}
        />
    );
}

export function EmptyState({ title, message, actionLabel, onAction, actionPending = false }: StateProps) {
    const { t } = useTranslation();

    return (
        <CompactEmptyState
            title={title}
            message={message}
            actionLabel={actionPending ? t("common.refreshing") : actionLabel}
            actionPending={actionPending}
            onAction={onAction}
            className={FULL_SCREEN_STATE_CLASSNAME}
        />
    );
}

/** Pull-to-refresh scroll container for list screens showing EmptyState or ErrorState. */
export function StateList({
    children,
    refreshing,
    onRefresh,
    contentContainerStyle,
}: {
    children: ReactNode;
    refreshing: boolean;
    onRefresh: () => void;
    contentContainerStyle?: StyleProp<ViewStyle>;
}) {
    return (
        <ScrollView
            className="flex-1"
            contentContainerStyle={[{ flexGrow: 1 }, contentContainerStyle]}
            contentInsetAdjustmentBehavior="automatic"
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
            {children}
        </ScrollView>
    );
}
