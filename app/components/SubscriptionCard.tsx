import { formatCurrency } from '@/lib/formatCurrency';
import { clsx } from 'clsx';
import dayjs from 'dayjs';
import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { usePostHog } from 'posthog-react-native';

interface SubscriptionCardProps {

    name: string;
    price: number;
    icon: any;
    billing: string;
    currency: string;
    color: string;
    category?: string;
    plan?: string;
    renewalDate?: string;
    onPress?: () => void;
    expanded?: boolean;
    paymentMethod?: string;
    startDate?: string;
    status?: "active" | "paused" | "cancelled"
}

const SubscriptionCard = ({ name, price, icon, billing, currency, expanded, color, category, plan, renewalDate, onPress, paymentMethod, startDate, status }: SubscriptionCardProps) => {
    const posthog = usePostHog();

    const handlePress = () => {
        if (!expanded) {
            posthog.capture('subscription_card_expanded', {
                subscription_name: name,
                price,
                currency,
                billing,
                category: category ?? plan ?? null,
            });
        }
        onPress?.();
    };

    return (
        <Pressable
            onPress={handlePress}
            className={clsx('sub-card my-4', expanded ? 'sub-card-expanded' : 'bg-card')}
            style={!expanded && color ? { backgroundColor: color } : {}}
        >
            <View className='sub-header relative  '>
                <View className='absolute -top-10  '>

                    <Image source={icon} className='sub-icon' />
                    {/* <View className='sub-copy'>
                        <Text numberOfLines={1} className='sub-title'>{name}</Text>
                        <Text className='sub-meta' numberOfLines={1} ellipsizeMode='tail'>
                            {category?.trim() || plan?.trim() || (renewalDate ? dayjs(renewalDate).format('MMM DD, YYYY') : '')}
                        </Text>
                    </View> */}
                </View>
                <View className='sub-price-box'>
                    <Text numberOfLines={1} className='sub-title'>{name}</Text>
                    <Text className='sub-price'>{formatCurrency(price, currency)}</Text>
                    <Text className='sub-billing'>{billing}</Text>
                </View>

            </View>

            {expanded && (
                <View className='sub-expanded'>
                    <View className='sub-details'>
                        <View className='sub-row'>
                            <View className='sub-row-copy'>

                                <Text className='sub-label'>
                                    Payment
                                </Text>
                                <Text className='sub-value' numberOfLines={1} ellipsizeMode='tail'>{paymentMethod?.trim()}</Text>
                            </View>
                        </View>
                    </View>
                    <View className='sub-details'>
                        <View className='sub-row'>
                            <View className='sub-row-copy'>

                                <Text className='sub-label'>
                                    Category
                                </Text>
                                <Text className='sub-value' numberOfLines={1} ellipsizeMode='tail'>{category?.trim() || plan?.trim()}</Text>
                            </View>
                        </View>
                    </View>
                    <View className='sub-details'>
                        <View className='sub-row'>
                            <View className='sub-row-copy'>

                                <Text className='sub-label'>
                                    Started
                                </Text>
                                <Text className='sub-value' numberOfLines={1} ellipsizeMode='tail'>{startDate ? dayjs(startDate).format('MMM DD, YYYY') : 'N/A'}</Text>
                            </View>
                        </View>
                    </View>
                    <View className='sub-details'>
                        <View className='sub-row'>
                            <View className='sub-row-copy'>

                                <Text className='sub-label'>
                                    Renewal date:
                                </Text>
                                <Text className='sub-value' numberOfLines={1} ellipsizeMode='tail'>{renewalDate ? dayjs(renewalDate).format('MMM DD, YYYY') : 'N/A'}</Text>
                            </View>
                        </View>
                    </View>
                    <View className='sub-details'>
                        <View className='sub-row'>
                            <View className='sub-row-copy'>

                                <Text className='sub-label'>
                                    Status:
                                </Text>
                                <Text className='sub-value' numberOfLines={1} ellipsizeMode='tail'>{status}</Text>
                            </View>
                        </View>
                    </View>
                </View>
            )}
        </Pressable>
    )
}

export default SubscriptionCard;
