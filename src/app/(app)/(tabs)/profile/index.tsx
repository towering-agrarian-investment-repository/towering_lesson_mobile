import { ProfileHeader } from "@/components/golf/profile/ProfileRows";
import {
    ProfileAppearanceSection,
    ProfileGeneralInfoSection,
    ProfileParentsSection,
    ProfilePersonalRecordSection,
    ProfileSchoolInfoSection,
    ProfileSettingsSection,
} from "@/components/golf/profile/ProfileSections";
import {
    LanguagePreferenceSheet,
    PrimaryColorPreferenceSheet,
    ThemePreferenceSheet,
} from "@/components/golf/profile/ProfilePreferenceSheet";
import { ProfileSignOutSheet } from "@/components/golf/profile/ProfileSignOutSheet";
import { ProfileSkeleton } from "@/components/golf/profile/ProfileSkeleton";
import { ProfileUpdateBanner } from "@/components/golf/profile/ProfileUpdateBanner";
import { ProfileVersionFooter } from "@/components/golf/profile/ProfileVersionFooter";
import { ActionButton, ErrorState, ImageViewerModal, Screen, triggerImpactHaptic } from "@/design-system";
import { showAppToast } from "@/design-system/components/AppToast";
import { useMemberLessonLogCount } from "@/lib/hook/useLessonLog";
import { useMemberGroups } from "@/lib/hook/useMemberLessonFlow";
import { usePullToRefresh } from "@/lib/hook/usePullToRefresh";
import { useGetMemberProfile } from "@/lib/hook/useUser";
import { signOut } from "@/service/auth";
import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { useFocusEffect, useIsFocused, useScrollToTop } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, View, type ScrollViewInstance } from "react-native";

export default function ProfileScreen() {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const [isSigningOut, setIsSigningOut] = useState(false);
    const [isSignOutSheetVisible, setIsSignOutSheetVisible] = useState(false);
    const [isImageViewerVisible, setIsImageViewerVisible] = useState(false);
    const signOutLocked = useRef(false);
    const scrollRef = useRef<ScrollViewInstance>(null);
    useScrollToTop(scrollRef);
    const [activePreference, setActivePreference] = useState<"language" | "theme" | "primaryColor" | null>(null);

    const isFocused = useIsFocused();
    const [hasVisited, setHasVisited] = useState(false);
    useFocusEffect(
        useCallback(() => {
            setHasVisited(true);
        }, []),
    );

    const { data: memberResponse, isLoading, isError, refetch, isRefetching } = useGetMemberProfile();
    const { data: lessonLogCountResponse, refetch: refetchLessonLogCount } = useMemberLessonLogCount(
        isFocused || hasVisited,
    );
    const { data: groupsResponse, refetch: refetchGroups } = useMemberGroups(isFocused || hasVisited);
    const { refreshing: isPullRefreshing, onRefresh: handlePullRefresh } = usePullToRefresh(() =>
        Promise.all([
            refetch({ cancelRefetch: false }),
            refetchLessonLogCount({ cancelRefetch: false }),
            refetchGroups({ cancelRefetch: false }),
        ]),
    );

    const member = memberResponse?.data;

    const handleSignOut = async () => {
        if (signOutLocked.current) return;
        triggerImpactHaptic(Haptics.ImpactFeedbackStyle.Medium);
        signOutLocked.current = true;
        setIsSigningOut(true);

        try {
            await signOut();
            queryClient.clear();
            setIsSignOutSheetVisible(false);
        } catch {
            showAppToast({
                message: t("profile.signOutError"),
                type: "error",
            });
        } finally {
            setIsSigningOut(false);
            signOutLocked.current = false;
        }
    };

    const confirmSignOut = () => {
        if (isSigningOut) {
            return;
        }

        setIsSignOutSheetVisible(true);
    };

    const closeSignOutSheet = () => {
        if (!signOutLocked.current) setIsSignOutSheetVisible(false);
    };

    const closePreferenceSheet = () => setActivePreference(null);
    const hasLoadError = isError && !memberResponse;

    return (
        <>
            <Screen
                scrollRef={scrollRef}
                contentClassName={isLoading ? "gap-6" : hasLoadError ? "grow" : undefined}
                bottomPadding={hasLoadError ? 16 : 24}
                bottomSafeArea={process.env.EXPO_OS === "ios"}
                refreshControl={
                    isLoading ? undefined : (
                        <RefreshControl refreshing={isPullRefreshing} onRefresh={handlePullRefresh} />
                    )
                }
            >
                {isLoading ? (
                    <ProfileSkeleton />
                ) : hasLoadError ? (
                    <ErrorState
                        title={t("home.couldNotLoadProfile")}
                        message={t("home.checkConnection")}
                        actionLabel={isRefetching ? t("common.refreshing") : t("common.refreshTryAgain")}
                        actionPending={isRefetching || isPullRefreshing}
                        onAction={handlePullRefresh}
                    />
                ) : (
                    <View className="gap-6">
                        <ProfileHeader
                            name={member?.name}
                            checkinNumber={member?.checkinNumber}
                            imageUrl={member?.profileImage}
                            onImagePress={() => setIsImageViewerVisible(true)}
                        />
                        <ProfileUpdateBanner />
                        <ProfilePersonalRecordSection
                            lessonLogCount={lessonLogCountResponse?.data}
                            hasGroups={Boolean(groupsResponse?.data.length)}
                        />

                        <ProfileGeneralInfoSection member={member} />

                        <ProfileSchoolInfoSection member={member} />

                        <ProfileParentsSection parents={member?.parents} />
                        <ProfileSettingsSection onLanguagePress={() => setActivePreference("language")} />

                        <ProfileAppearanceSection
                            onThemePress={() => setActivePreference("theme")}
                            onPrimaryColorPress={() => setActivePreference("primaryColor")}
                        />

                        <View className="gap-4">
                            <ActionButton
                                label={isSigningOut ? t("profile.loggingOut") : t("profile.logOut")}
                                tone="danger"
                                appearance="outlined"
                                loading={isSigningOut}
                                onPress={confirmSignOut}
                            />
                            <ProfileVersionFooter />
                        </View>
                    </View>
                )}
            </Screen>

            <LanguagePreferenceSheet isPresented={activePreference === "language"} onDismiss={closePreferenceSheet} />
            <ThemePreferenceSheet isPresented={activePreference === "theme"} onDismiss={closePreferenceSheet} />
            <PrimaryColorPreferenceSheet
                isPresented={activePreference === "primaryColor"}
                onDismiss={closePreferenceSheet}
            />

            <ImageViewerModal
                visible={isImageViewerVisible}
                imageUri={member?.profileImage ?? null}
                accessibilityLabel={t("profile.viewProfilePhoto")}
                onClose={() => setIsImageViewerVisible(false)}
            />

            <ProfileSignOutSheet
                isPresented={isSignOutSheetVisible}
                isSigningOut={isSigningOut}
                onDismiss={closeSignOutSheet}
                onConfirm={handleSignOut}
            />
        </>
    );
}
