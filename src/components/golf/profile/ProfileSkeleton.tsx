import { Skeleton } from "@/design-system";
import { View } from "react-native";

export function ProfileSkeleton() {
    return (
        <>
            <View className="flex-row items-center gap-4">
                <Skeleton className="h-20 w-20 rounded-full" />
                <View className="min-w-0 flex-1 gap-2">
                    <Skeleton className="h-6 w-40 rounded-md" />
                    <Skeleton className="h-4 w-28 rounded-md" />
                </View>
            </View>
            <View className="gap-6">
                {Array.from({ length: 4 }, (_, index) => (
                    <View key={index} className="gap-2">
                        <Skeleton className="mx-4 h-4 w-24 rounded-md" />
                        <View className="gap-4 rounded-2xl border border-border/60 bg-surface p-4">
                            <Skeleton className="h-5 w-full rounded-md" />
                            <Skeleton className="h-5 w-3/4 rounded-md" />
                        </View>
                    </View>
                ))}
            </View>
        </>
    );
}
