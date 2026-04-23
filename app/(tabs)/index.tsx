import "@/global.css";
import { formatCurrency } from "@/lib/formatCurrency";
import dayjs from "dayjs";
import { styled } from "nativewind";
import { useState } from "react";
import { FlatList, Image, Pressable, Text, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";
import { usePostHog } from "posthog-react-native";
import ListHeading from "../components/ListHeading";
import SubscriptionCard from "../components/SubscriptionCard";
import UpComingSubscriptionCard from "../components/UpComingSubscriptionCard";
import { HOME_BALANCE, HOME_SUBSCRIPTIONS, HOME_USER, UPCOMING_SUBSCRIPTIONS } from "../constants/Data";
import { Icons } from "../constants/Icons";
import images from "../constants/images";


const SafeAreaView = styled(RNSafeAreaView);

export default function Home() {
    const [expandedSubscriptionId, setExpandedSubscriptionId] = useState<string | null>(null);
    const posthog = usePostHog();

    const handleAddSubscription = () => {
        posthog.capture("add_subscription_tapped");
    };

    return (
        <SafeAreaView className="flex-1 bg-background pl-5 pr-5 ">
            <FlatList
                data={HOME_SUBSCRIPTIONS}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <SubscriptionCard
                        {...item}
                        expanded={expandedSubscriptionId === item.id}
                        onPress={() => setExpandedSubscriptionId((prev: any) => (prev === item.id ? null : item.id))}
                    />
                )}

                ListHeaderComponent={
                    <>
                        <ListHeading title="All Subscriptions" />

                        <View className="home-header">

                            <View className="home-user"></View>
                            <Image source={images.avatar} resizeMode="contain" className="home-avatar" />
                            <Text className="home-user-name">{HOME_USER.name}</Text>
                            <Pressable onPress={handleAddSubscription} testID="add-subscription-button">
                                <Image source={Icons.add} resizeMode="contain" className="home-add-icon" />
                            </Pressable>
                        </View>

                        <View className="home-balance-card">
                            <Text className="home-balance-label">
                                Balance
                            </Text>
                            <View className="home-balance-row">
                                <Text className="home-balance-amount">{formatCurrency(HOME_BALANCE.amount, "USD")}</Text>
                                <Text className="home-balance-date">{dayjs(HOME_BALANCE.nextRenewalDate).format('MMM DD, YYYY')}</Text>
                            </View>
                        </View>
                        <View>
                            <ListHeading title="Upcoming" />
                            <FlatList
                                data={UPCOMING_SUBSCRIPTIONS}
                                keyExtractor={(item) => item.id}
                                renderItem={({ item }) => <UpComingSubscriptionCard data={item} />}
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                ListEmptyComponent={<Text className="home-empty-state">No upcoming subscriptions</Text>}
                            />
                        </View>


                        <View className="h-4" />
                    </>
                }
                ListEmptyComponent={<Text className="home-empty-state">No subscriptions</Text>}
                extraData={expandedSubscriptionId}
                showsVerticalScrollIndicator={false}
                ItemSeparatorComponent={() => <View className="h-4" />}
                contentContainerClassName="pb-18"
            />
        </SafeAreaView>
    );
}

