import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { MathUtils } from '../../api/math/MathUtils';



/**抽卡信息属性枚举*/
export const enum E_Lottery {
	/**索引*/
	BASE_INDEX,
	/**随机种子*/
	RANDOM_SEED,
	/**抽卡累计次数*/
	DROP_COUNT,
	/**抽奖时间*/
	LOTTERY_TIME,
	/**已抽奖次数*/
	LOTTERY_TIMES_DAILY,
	/**枚举数量*/
	EnumCount
}


/**抽卡信息*/
export class Lottery {
	/**缓存池*/
	private static POOL: Lottery[] = [];

	/**创建入口*/
	public static create(json?: string): Lottery {
		const c = this.POOL.pop() || new Lottery();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**索引 (uint32, uint8)*/
	protected _baseIndex: HashMap<number, number> = null;
	/**随机种子 (uint32, uint32)*/
	protected _randomSeed: HashMap<number, number> = null;
	/**抽卡累计次数 (uint32, uint16)*/
	protected _dropCount: HashMap<number, number> = null;
	/**抽奖时间 (uint32, uint16)*/
	protected _lotteryTime: HashMap<number, number> = null;
	/**已抽奖次数 (uint32, uint16)*/
	protected _lotteryTimesDaily: HashMap<number, number> = null;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (Lottery.POOL.indexOf(this) === -1) {
			Lottery.POOL.push(this);
		}
	}

	/**设置索引*/
	public putBaseIndex(k: number, v: number): number {
		const ov = this._baseIndex.put(k, v);
		return ov || 0;
	}


	/**获取索引*/
	public getBaseIndex(k: number) {
		return this._baseIndex.get(k) || 0;
	}


	/**删除索引*/
	public removeBaseIndex(k: number): number {
		const ov = this._baseIndex.remove(k);
		return ov || 0;
	}


	/**获取索引映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getBaseIndexKeys(): number[] {
		return this._baseIndex.getKeys();
	}


	/**获取索引映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getBaseIndexValues(): number[] {
		return this._baseIndex.getValues();
	}


	/**清空索引映射表*/
	public clearBaseIndexMap(): void {
		this._baseIndex.clear();
	}


	/**设置随机种子*/
	public putRandomSeed(k: number, v: number): number {
		const ov = this._randomSeed.put(k, v);
		return ov || 0;
	}


	/**获取随机种子*/
	public getRandomSeed(k: number) {
		return this._randomSeed.get(k) || 0;
	}


	/**删除随机种子*/
	public removeRandomSeed(k: number): number {
		const ov = this._randomSeed.remove(k);
		return ov || 0;
	}


	/**获取随机种子映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getRandomSeedKeys(): number[] {
		return this._randomSeed.getKeys();
	}


	/**获取随机种子映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getRandomSeedValues(): number[] {
		return this._randomSeed.getValues();
	}


	/**清空随机种子映射表*/
	public clearRandomSeedMap(): void {
		this._randomSeed.clear();
	}


	/**设置抽卡累计次数*/
	public putDropCount(k: number, v: number): number {
		const ov = this._dropCount.put(k, v);
		return ov || 0;
	}


	/**获取抽卡累计次数*/
	public getDropCount(k: number) {
		return this._dropCount.get(k) || 0;
	}


	/**删除抽卡累计次数*/
	public removeDropCount(k: number): number {
		const ov = this._dropCount.remove(k);
		return ov || 0;
	}


	/**获取抽卡累计次数映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getDropCountKeys(): number[] {
		return this._dropCount.getKeys();
	}


	/**获取抽卡累计次数映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getDropCountValues(): number[] {
		return this._dropCount.getValues();
	}


	/**清空抽卡累计次数映射表*/
	public clearDropCountMap(): void {
		this._dropCount.clear();
	}


	/**设置抽奖时间*/
	public putLotteryTime(k: number, v: number): number {
		const ov = this._lotteryTime.put(k, v);
		return ov || 0;
	}


	/**获取抽奖时间*/
	public getLotteryTime(k: number) {
		return this._lotteryTime.get(k) || 0;
	}


	/**删除抽奖时间*/
	public removeLotteryTime(k: number): number {
		const ov = this._lotteryTime.remove(k);
		return ov || 0;
	}


	/**获取抽奖时间映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getLotteryTimeKeys(): number[] {
		return this._lotteryTime.getKeys();
	}


	/**获取抽奖时间映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getLotteryTimeValues(): number[] {
		return this._lotteryTime.getValues();
	}


	/**清空抽奖时间映射表*/
	public clearLotteryTimeMap(): void {
		this._lotteryTime.clear();
	}


	/**设置已抽奖次数*/
	public putLotteryTimesDaily(k: number, v: number): number {
		const ov = this._lotteryTimesDaily.put(k, v);
		return ov || 0;
	}


	/**获取已抽奖次数*/
	public getLotteryTimesDaily(k: number) {
		return this._lotteryTimesDaily.get(k) || 0;
	}


	/**删除已抽奖次数*/
	public removeLotteryTimesDaily(k: number): number {
		const ov = this._lotteryTimesDaily.remove(k);
		return ov || 0;
	}


	/**获取已抽奖次数映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getLotteryTimesDailyKeys(): number[] {
		return this._lotteryTimesDaily.getKeys();
	}


	/**获取已抽奖次数映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getLotteryTimesDailyValues(): number[] {
		return this._lotteryTimesDaily.getValues();
	}


	/**清空已抽奖次数映射表*/
	public clearLotteryTimesDailyMap(): void {
		this._lotteryTimesDaily.clear();
	}



	/**通过枚举获取值*/
	public getV(k: E_Lottery): any {
		switch (k) {
			case E_Lottery.BASE_INDEX: return this._baseIndex;
			case E_Lottery.RANDOM_SEED: return this._randomSeed;
			case E_Lottery.DROP_COUNT: return this._dropCount;
			case E_Lottery.LOTTERY_TIME: return this._lotteryTime;
			case E_Lottery.LOTTERY_TIMES_DAILY: return this._lotteryTimesDaily;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_Lottery, v: any): void {
		switch (k) {
			case E_Lottery.BASE_INDEX: this._baseIndex = v; break;
			case E_Lottery.RANDOM_SEED: this._randomSeed = v; break;
			case E_Lottery.DROP_COUNT: this._dropCount = v; break;
			case E_Lottery.LOTTERY_TIME: this._lotteryTime = v; break;
			case E_Lottery.LOTTERY_TIMES_DAILY: this._lotteryTimesDaily = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//索引
		if (this._baseIndex) {
			this._baseIndex.clear();
		}
		else {
			this._baseIndex = new HashMap<number, number>();
		}
		//随机种子
		if (this._randomSeed) {
			this._randomSeed.clear();
		}
		else {
			this._randomSeed = new HashMap<number, number>();
		}
		//抽卡累计次数
		if (this._dropCount) {
			this._dropCount.clear();
		}
		else {
			this._dropCount = new HashMap<number, number>();
		}
		//抽奖时间
		if (this._lotteryTime) {
			this._lotteryTime.clear();
		}
		else {
			this._lotteryTime = new HashMap<number, number>();
		}
		//已抽奖次数
		if (this._lotteryTimesDaily) {
			this._lotteryTimesDaily.clear();
		}
		else {
			this._lotteryTimesDaily = new HashMap<number, number>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._baseIndex.size() > 0) {
			const ks = this._baseIndex.getKeys();
			const vs = this._baseIndex.getValues();
			json.baseIndex = [ks, vs];
		}
		if (this._randomSeed.size() > 0) {
			const ks = this._randomSeed.getKeys();
			const vs = this._randomSeed.getValues();
			json.randomSeed = [ks, vs];
		}
		if (this._dropCount.size() > 0) {
			const ks = this._dropCount.getKeys();
			const vs = this._dropCount.getValues();
			json.dropCount = [ks, vs];
		}
		if (this._lotteryTime.size() > 0) {
			const ks = this._lotteryTime.getKeys();
			const vs = this._lotteryTime.getValues();
			json.lotteryTime = [ks, vs];
		}
		if (this._lotteryTimesDaily.size() > 0) {
			const ks = this._lotteryTimesDaily.getKeys();
			const vs = this._lotteryTimesDaily.getValues();
			json.lotteryTimesDaily = [ks, vs];
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.baseIndex) {
			const ks: number[] = json.baseIndex[0];
			const vs: number[] = json.baseIndex[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._baseIndex.setKeyAndValueList(ks, vs);
			}
			else if (json.baseIndex.getKeys && json.baseIndex.getValues) {	//结构体
				const ks2 = json.baseIndex.getKeys();
				const vs2 = json.baseIndex.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._baseIndex.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		if (json.randomSeed) {
			const ks: number[] = json.randomSeed[0];
			const vs: number[] = json.randomSeed[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._randomSeed.setKeyAndValueList(ks, vs);
			}
			else if (json.randomSeed.getKeys && json.randomSeed.getValues) {	//结构体
				const ks2 = json.randomSeed.getKeys();
				const vs2 = json.randomSeed.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._randomSeed.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		if (json.dropCount) {
			const ks: number[] = json.dropCount[0];
			const vs: number[] = json.dropCount[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._dropCount.setKeyAndValueList(ks, vs);
			}
			else if (json.dropCount.getKeys && json.dropCount.getValues) {	//结构体
				const ks2 = json.dropCount.getKeys();
				const vs2 = json.dropCount.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._dropCount.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		if (json.lotteryTime) {
			const ks: number[] = json.lotteryTime[0];
			const vs: number[] = json.lotteryTime[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._lotteryTime.setKeyAndValueList(ks, vs);
			}
			else if (json.lotteryTime.getKeys && json.lotteryTime.getValues) {	//结构体
				const ks2 = json.lotteryTime.getKeys();
				const vs2 = json.lotteryTime.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._lotteryTime.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		if (json.lotteryTimesDaily) {
			const ks: number[] = json.lotteryTimesDaily[0];
			const vs: number[] = json.lotteryTimesDaily[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._lotteryTimesDaily.setKeyAndValueList(ks, vs);
			}
			else if (json.lotteryTimesDaily.getKeys && json.lotteryTimesDaily.getValues) {	//结构体
				const ks2 = json.lotteryTimesDaily.getKeys();
				const vs2 = json.lotteryTimesDaily.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._lotteryTimesDaily.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		//索引
		{
			const ks = this._baseIndex.getKeys();
			const vs = this._baseIndex.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				byte.writeUint8(vs[i]);
			}
		}
		//随机种子
		{
			const ks = this._randomSeed.getKeys();
			const vs = this._randomSeed.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				byte.writeUint32(vs[i]);
			}
		}
		//抽卡累计次数
		{
			const ks = this._dropCount.getKeys();
			const vs = this._dropCount.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				byte.writeUint16(vs[i]);
			}
		}
		//抽奖时间
		{
			const ks = this._lotteryTime.getKeys();
			const vs = this._lotteryTime.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				byte.writeUint16(vs[i]);
			}
		}
		//已抽奖次数
		{
			const ks = this._lotteryTimesDaily.getKeys();
			const vs = this._lotteryTimesDaily.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				byte.writeUint16(vs[i]);
			}
		}
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		//索引
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = byte.readUint8();
				this._baseIndex.put(k, v);
			}
		}
		//随机种子
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = byte.readUint32();
				this._randomSeed.put(k, v);
			}
		}
		//抽卡累计次数
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = byte.readUint16();
				this._dropCount.put(k, v);
			}
		}
		//抽奖时间
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = byte.readUint16();
				this._lotteryTime.put(k, v);
			}
		}
		//已抽奖次数
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = byte.readUint16();
				this._lotteryTimesDaily.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): Lottery {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = Lottery.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**比对不一致结果*/
	public getCompareInfo(other: Lottery): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];


		//已抽奖次数
		{
			const idx = E_Lottery.LOTTERY_TIMES_DAILY;
			const ks1 = this._lotteryTimesDaily.getKeys();
			const ks2 = other._lotteryTimesDaily.getKeys();
			const vs1 = this._lotteryTimesDaily.getValues();
			const vs2 = other._lotteryTimesDaily.getValues();
			const rs = MathUtils.intersectSortedArray(ks1, ks2, vs1, vs2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getLotteryTimesDaily(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getLotteryTimesDaily(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[2].length > 0) {
				const list = rs[2];
				for (let i = 0, len = list.length; i < len; i++) {
					updates.push(idx, list[i], 0);
				}
			}
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}

}
