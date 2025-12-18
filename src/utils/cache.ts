export interface CacheContent<T> {
    value: T,
    createTime: number
}


export class CACHE<T> {
    content: Map<string, CacheContent<T>>
    maxTime = 3000
    constructor(maxTime?: number) {
        if (maxTime) {
            this.maxTime = maxTime
        }

        this.content = new Map()
    }

    set(key: string, value: T): T | null {
        this.content.set(key, {
            value,
            createTime: new Date().getTime()
        })
        return this.get(key)

    }
    _isExpired(content: CacheContent<T>): boolean {
        const now = new Date().getTime()
        if (content) {
            if (now - content.createTime > this.maxTime) {
                return true
            }
        }
        return false

    }
    get(key: string): T | null {
        const content = this.content.get(key)
        if (content) {
            if (this._isExpired(content)) {
                return null
            } else {
                return content.value

            }
        }
        return null


    }
    remove(key: string): void {
        this.content.delete(key)
    }

}