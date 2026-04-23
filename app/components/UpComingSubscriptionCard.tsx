import type { UpcomingSubscription } from '@/app/constants/Data'
import { formatCurrency } from '@/lib/formatCurrency'

import React from 'react'
import { Image, Text, View } from 'react-native'
const UpComingSubscriptionCard = ({data}: {data: UpcomingSubscription}) => {
  return (
    <View className='upcoming-card'>
      <View className='upcoming-row'>

      <Image source={data.icon} className='upcoming-icon'/>
      <View className='upcoming-price'>
        <Text>{formatCurrency(data.price, data.currency)}</Text>
    <Text className='upcoming-meta' numberOfLines={1}>
      {data.daysLeft} {data.daysLeft > 1 ? 'days left' : 'last day'} 
    </Text>
      </View>
      </View>
      <Text className='upcoming-name' numberOfLines={1}>
        {data.name}
      </Text>
    </View>
  )
}

export default UpComingSubscriptionCard