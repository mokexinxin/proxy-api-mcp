import {
    type RequestPreprocessor,
    type RequestData,
    type HttpMethod
} from '../types';
import { CACHE } from "../../../utils/cache"
import { env } from '../../../config/env'
import { ApiExecutor } from '../executor';
import * as crypto from "crypto";

/**
 * 金蝶云token
 */
export interface KingdeeToken {
    "SessionId": string,
    "KDSVCSessionId": string

}
export class KingdeeAsyncFetchTokenPreprocessor implements RequestPreprocessor {
    readonly name = 'kingdee_Preprocessor';
    cache: CACHE<KingdeeToken>
    readonly domain: string = env.get('KINGDEE_DOMAIN');
    readonly appId: string = env.get('KINGDEE_APP_ID');
    readonly username: string = env.get('KINGDEE_USERNAME');
    readonly algorithm: string = env.get('KINGDEE_ALGORITHM');
    readonly secret: string = env.get('KINGDEE_SECRET');
    readonly lcid: string = env.get('KINGDEE_LCID');
    readonly acctId: string = env.get('KINGDEE_ACCT_ID');
    constructor() {
        this.cache = new CACHE()
    }
    async preprocess(
        requestData: RequestData
    ): Promise<RequestData> {
        const token = await this.getToken()
        if (requestData.body) {
            // kingdee_request
            const body = requestData.body as {
                kingdee_path: string
                kingdee_query: Record<string, unknown>,
                kingdee_method: HttpMethod,
                // token: string
            }
            // kingdee_url
            let kingdeeUrl = null
            const totalPath = this.domain + body.kingdee_path
            const lowerPath = totalPath.toLowerCase()
            if (lowerPath.endsWith('.common.kdsvc')) {
                kingdeeUrl = lowerPath
            } else {
                kingdeeUrl = `${lowerPath}.common.kdsvc`
            }
            if (body.kingdee_query) {
                const queryParams = Object.keys(body.kingdee_query)
                    .map(key => `${key}=${String(body.kingdee_query[key])}`)
                    .join("&");

                const linkCode = kingdeeUrl.includes("?") ? "&" : "?";
                kingdeeUrl = kingdeeUrl + linkCode + queryParams

            }
            // timestamp
            const timestamp = Date.now().toString()
            // api_signature
            const apigwSec = this.appId.split("_")[1];
            const urlPath = encodeURIComponent(totalPath);
            const context =
                `POST
${urlPath}

x-api-nonce:${timestamp}
x-api-timestamp:${timestamp}
`
            const signature = crypto
                .createHmac('HmacSHA256', apigwSec)
                .update(context)
                .digest("base64");
            // kdJson
            const data = `${this.appId},${this.username},${this.lcid},`
            const dataSignature = crypto
                .createHmac('HmacSHA256', this.secret)
                .update(this.appId + data)
                .digest('base64');
            const kdJson = {
                kd_appData: Buffer.from(data, "utf8").toString("base64"),
                kd_signature: dataSignature
            }

            let requestBody = {}
            if (body.kingdee_method === 'GET') {
                requestBody = {}
            } else {
                requestBody = body
            }
            let bodyToken: Record<string, unknown> = {}
            if (typeof token === 'string') {
                bodyToken = JSON.parse(token)
            } else {
                bodyToken = token as unknown as Record<string, unknown>
            }
            const cookie = `ASP.NET_SessionId=${String(bodyToken.SessionId)};kdservice-sessionid=${String(bodyToken.KDSVCSessionId)}`

            const apiExec = new ApiExecutor({
                name: this.name,
                description: '',
                method: 'GET',
                // TODO
                path: this.domain,
                headers: {
                    'Content-Type': 'application/json;charset=UTF-8',
                    'Cookie': cookie,
                    'X-Api-ClientID': '2.0',
                    'x-api-timestamp': timestamp,
                    'x-api-nonce': timestamp,
                    "x-api-signheaders": "X-Api-TimeStamp,X-Api-Nonce",
                    "X-Api-Signature": signature,
                    'X-Kd-Appkey': this.appId,
                    "X-Kd-Appdata": kdJson.kd_appData,
                    "X-Kd-Signature": kdJson.kd_signature
                },
                baseUrl: this.domain,

            })
            await apiExec.execute(requestBody).then((resp) => {
                return resp
            })
        }
        return requestData;
    }

    async getToken(): Promise<KingdeeToken | null> {
        let resultToken = {} as KingdeeToken | null
        // kingdee_cache_key
        const cachekey = `${this.acctId}:${this.appId}:${this.username}`
        // kingdee_hazelcast
        resultToken = this.cache.get(cachekey)
        if (resultToken) {
            // nothing
        } else {
            const apiExec = new ApiExecutor({
                name: this.name,
                description: '',
                method: 'POST',
                // TODO
                path: `${this.domain}/K3Cloud/Kingdee.BOS.WebApi.ServicesStub.AuthService.LoginBySign.common.kdsvc`,
                baseUrl: this.domain,
            })
            // 请求body
            const ts = Math.floor(Date.now() / 1000).toString()
            const arr = [this.acctId, this.username, this.appId, this.secret, ts].sort()
            const sign = crypto.createHash(this.algorithm)
                .update(arr.join(""), 'utf8')
                .digest('hex'); // 输出十六进制，可改为 'base64'

            const parameters = [
                this.acctId, this.username, this.appId, ts, sign, this.lcid
            ]
            resultToken = await apiExec.execute({ parameters }).then((resp) => {
                const result = resp as {
                    LoginResultType: number,
                    KDSVCSessionId: string
                    Context: {
                        SessionId: string
                    }
                }

                if (result && result.LoginResultType === 1) {
                    const cacheValue = { "SessionId": result.Context.SessionId, "KDSVCSessionId": result.KDSVCSessionId }
                    this.cache.set(cachekey, cacheValue)
                    return cacheValue
                } else {
                    // 报错
                    throw new Error("请求内容为空");
                }
            })
        }
        return resultToken
    }

}