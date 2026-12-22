package com.krikbuzz.config;

import com.krikbuzz.websocket.RedisBallSubscriber;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.connection.RedisStandaloneConfiguration;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.listener.PatternTopic;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;

@Configuration
@ConditionalOnProperty(name = "app.redis.enabled", havingValue = "true")
public class RedisConfig {

    private static final Logger log = LoggerFactory.getLogger(RedisConfig.class);

    @Bean
    public RedisConnectionFactory redisConnectionFactory(AppProperties props) {
        RedisStandaloneConfiguration config = new RedisStandaloneConfiguration();
        config.setHostName(props.getRedis().getHost());
        config.setPort(props.getRedis().getPort());
        if (props.getRedis().getPassword() != null && !props.getRedis().getPassword().isBlank()) {
            config.setPassword(props.getRedis().getPassword());
        }
        log.info("Configuring Redis Pub/Sub & rate limiting at {}:{}", props.getRedis().getHost(), props.getRedis().getPort());
        return new LettuceConnectionFactory(config);
    }

    @Bean
    public StringRedisTemplate stringRedisTemplate(RedisConnectionFactory factory) {
        return new StringRedisTemplate(factory);
    }

    @Bean
    public RedisMessageListenerContainer redisMessageListenerContainer(
            RedisConnectionFactory factory,
            RedisBallSubscriber subscriber,
            AppProperties props) {
        RedisMessageListenerContainer container = new RedisMessageListenerContainer();
        container.setConnectionFactory(factory);
        String pattern = props.getRedis().getChannelPrefix() + "*";
        container.addMessageListener(subscriber, new PatternTopic(pattern));
        log.info("Subscribed to Redis Pub/Sub pattern: {}", pattern);
        return container;
    }
}
