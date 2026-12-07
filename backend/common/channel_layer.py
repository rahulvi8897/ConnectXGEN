from channels_redis.core import RedisChannelLayer


class ConnectXGENChannelLayer(RedisChannelLayer):
    """Channels Redis layer with a conservative blocking timeout.

    redis-py 8.x can raise a socket timeout instead of returning ``None`` for
    ``BZPOPMIN`` waits of 5 seconds or more against some Redis builds. Keeping the
    receive poll under that boundary lets idle WebSocket connections wait cleanly.
    """

    brpop_timeout = 4
