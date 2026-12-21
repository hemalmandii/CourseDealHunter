import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, FlatList, ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { fetchDeals } from '../../src/services/api';
import { CourseCard } from '../../src/components/CourseCard';
import { CustomHeader } from '../../src/components/CustomHeader';
import { AnimatedFadeInView } from '../../src/components/AnimatedFadeInView';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { getDeviceId } from '../../src/utils/storage';

export default function FeedScreen() {
    const [deals, setDeals] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const offset = useRef(0);
    const pending = useRef(false);
    const more = useRef(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState(false);
    const router = useRouter();

    const loadDeals = useCallback(async (reset: boolean) => {
        if (pending.current || (!reset && !more.current)) return;
        pending.current = true;
        setError(false);
        setLoading(true);
        const start = reset ? 0 : offset.current;
        const size = 10;
        try {
            const rows = await fetchDeals(start, size + 1, await getDeviceId());
            const page = rows.slice(0, size);
            more.current = rows.length > size;
            offset.current = start + page.length;
            setDeals(previous => {
                if (reset) return page;
                const ids = new Set(previous.map(item => item.id));
                return [...previous, ...page.filter((item: { id: string }) => !ids.has(item.id))];
            });
        } catch {
            setError(true);
        } finally {
            pending.current = false;
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { void loadDeals(true); }, [loadDeals]);

    const onRefresh = () => {
        if (pending.current) return;
        setRefreshing(true);
        void loadDeals(true);
    };

    const renderFooter = () => {
        if (error) {
            return (
                <TouchableOpacity onPress={() => loadDeals(deals.length === 0)} accessibilityRole="button">
                    <Text style={styles.empty}>Courses couldn’t load. Tap to retry.</Text>
                </TouchableOpacity>
            );
        }
        if (!loading || refreshing) return null;
        return (
            <View style={styles.footer}>
                <ActivityIndicator size="small" color="#A435F0" />
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <CustomHeader
                title="SkillLoot"
                rightAction={
                    <TouchableOpacity onPress={() => router.push('/(tabs)/explore')}>
                        <Ionicons name="search" size={24} color="#111" />
                    </TouchableOpacity>
                }
            />
            {loading && !deals.length && !refreshing ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color="#111" />
                </View>
            ) : (
                <FlatList
                    data={deals}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item, index }) => (
                        <AnimatedFadeInView index={index}>
                            <CourseCard
                                deal={item}
                                initialIsSaved={item.is_saved}
                            />
                        </AnimatedFadeInView>
                    )}
                    onRefresh={onRefresh}
                    refreshing={refreshing}
                    onEndReached={error ? undefined : () => loadDeals(false)}
                    onEndReachedThreshold={0.35}
                    ListFooterComponent={renderFooter}
                    ListEmptyComponent={!loading && !error ? <Text style={styles.empty}>No deals found</Text> : null}
                    contentContainerStyle={{ paddingTop: 16 }}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F0F4F8',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    footer: {
        paddingVertical: 20,
    },
    empty: {
        textAlign: 'center',
        marginTop: 50,
        fontSize: 16,
        color: '#666',
    },
});
