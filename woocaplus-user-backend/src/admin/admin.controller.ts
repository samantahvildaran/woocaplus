import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { AdminKeyGuard } from './admin-key.guard';
import { UsersService } from '../users/users.service';
import { BankCardsService } from '../wallet/bank-cards.service';
import { BankCardStatus } from '../wallet/entities/bank-card.entity';
import { PlansService } from '../plans/plans.service';

@Controller('admin')
@UseGuards(AdminKeyGuard)
export class AdminController {
  constructor(
    private readonly usersService: UsersService,
    private readonly bankCardsService: BankCardsService,
    private readonly plansService: PlansService,
  ) {}

  // ----- پلن‌ها و پرمیشن‌بندی -----

  @Get('plans')
  listPlans() {
    return this.plansService.findAllForAdmin();
  }

  @Get('plans/:id')
  getPlan(@Param('id', ParseIntPipe) id: number) {
    return this.plansService.findById(id);
  }

  @Post('plans')
  createPlan(@Body() body: any) {
    return this.plansService.create(body);
  }

  @Patch('plans/:id')
  updatePlan(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.plansService.updatePlan(id, body);
  }

  @Delete('plans/:id')
  async deletePlan(@Param('id', ParseIntPipe) id: number) {
    await this.plansService.removePlan(id);
    return { success: true };
  }

  @Get('customers')
  async listCustomers() {
    const users = await this.usersService.findAll();
    return users.map((u) => this.serializeUser(u));
  }

  @Get('customers/:id')
  async getCustomer(@Param('id') id: string) {
    const user = await this.usersService.findById(id);
    const cards = await this.bankCardsService.list(id);
    return {
      ...this.serializeUser(user),
      bankCards: cards,
    };
  }

  @Patch('bank-cards/:id')
  async setCardStatus(
    @Param('id') id: string,
    @Body() body: { status: 'verified' | 'rejected' },
  ) {
    if (!['verified', 'rejected'].includes(body.status)) {
      throw new BadRequestException('وضعیت نامعتبر است');
    }

    const status =
      body.status === 'verified'
        ? BankCardStatus.VERIFIED
        : BankCardStatus.REJECTED;

    return this.bankCardsService.setStatus(id, status);
  }

  private serializeUser(user: any) {
    return {
      id: user.id,
      firstName: user.firstName,
      familyName: user.familyName,
      mobile: user.mobile,
      email: user.email,
      personType: user.personType,
      companyName: user.companyName,
      businessName: user.businessName,
      plan: user.plan ? { name: user.plan.name, slug: user.plan.slug } : null,
      billingCycle: user.billingCycle,
      paymentStatus: user.paymentStatus,
      planStartDate: user.planStartDate,
      planEndDate: user.planEndDate,
      planPrice: user.planPrice,
      status: user.status,
      walletBalance: user.walletBalance,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
    };
  }
}
