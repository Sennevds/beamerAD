const axios = require('axios');

class AutodartsAuth {
    constructor(email, password, clientId, clientSecret) {
        this.email = email;
        this.password = password;
        this.clientId = clientId;
        this.clientSecret = clientSecret; // Optional, might not be needed for all flows but keeping for compatibility
        this.authUrl = 'https://login.autodarts.io';
        this.realm = 'autodarts';
        this.accessToken = null;
        this.refreshToken = null;
        this.userId = null;
        this.expiresAt = null;
        this.refreshExpiresAt = null;
    }

    async getToken() {
        try {
            const tokenUrl = `${this.authUrl}/realms/${this.realm}/protocol/openid-connect/token`;

            const params = new URLSearchParams();
            params.append('client_id', this.clientId);
            if (this.clientSecret) {
                params.append('client_secret', this.clientSecret);
            }
            params.append('grant_type', 'password');
            params.append('username', this.email);
            params.append('password', this.password);

            const response = await axios.post(tokenUrl, params, {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
            });

            this.setTokens(response.data);

            // Get user info to verify and get ID
            await this.getUserInfo();

            console.log('✅ [Auth] Authentication successful');

            return this.accessToken;
        } catch (error) {
            console.error('❌ [Auth] Authentication failed:', error.response?.data || error.message);
            throw error;
        }
    }

    async getUserInfo() {
        try {
            const userInfoUrl = `${this.authUrl}/realms/${this.realm}/protocol/openid-connect/userinfo`;
            const response = await axios.get(userInfoUrl, {
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                },
            });

            this.userId = response.data.sub;
            return response.data;
        } catch (error) {
            console.error('Failed to get user info:', error.message);
            throw error; // Re-throw to handle upstream
        }
    }

    async refreshAccessToken() {
        try {
            const tokenUrl = `${this.authUrl}/realms/${this.realm}/protocol/openid-connect/token`;

            const params = new URLSearchParams();
            params.append('client_id', this.clientId);
            if (this.clientSecret) {
                params.append('client_secret', this.clientSecret);
            }
            params.append('grant_type', 'refresh_token');
            params.append('refresh_token', this.refreshToken);

            const response = await axios.post(tokenUrl, params, {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
            });

            this.setTokens(response.data);
            console.log('🔄 [Auth] Token refreshed');

            return this.accessToken;
        } catch (error) {
            console.error('Token refresh failed, getting new token:', error.message);
            return await this.getToken();
        }
    }

    setTokens(tokenData) {
        this.accessToken = tokenData.access_token;
        this.refreshToken = tokenData.refresh_token;

        const now = Date.now();
        this.expiresAt = now + (tokenData.expires_in * 1000 * 0.9); // 90% of expiry time
        this.refreshExpiresAt = now + (tokenData.refresh_expires_in * 1000 * 0.9);
    }

    async ensureValidToken() {
        const now = Date.now();

        if (!this.accessToken || now >= this.expiresAt) {
            if (now < this.refreshExpiresAt && this.refreshToken) {
                return await this.refreshAccessToken();
            } else {
                return await this.getToken();
            }
        }

        return this.accessToken;
    }

    startTokenRefreshTimer() {
        setInterval(async () => {
            try {
                await this.ensureValidToken();
            } catch (error) {
                console.error('Token refresh timer error:', error.message);
            }
        }, 60000); // Check every minute
    }
}

module.exports = AutodartsAuth;
