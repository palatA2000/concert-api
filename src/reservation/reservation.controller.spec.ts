import { UnauthorizedException } from '@nestjs/common';
import { ReservationController } from './reservation.controller';
import { ReservationService } from './reservation.service';

type ReservationServiceMock = {
  getSummary: jest.Mock;
  getTransactionHistory: jest.Mock;
  reserve: jest.Mock;
  cancel: jest.Mock;
};

describe('ReservationController', () => {
  let controller: ReservationController;
  let reservationService: ReservationServiceMock;

  beforeEach(() => {
    reservationService = {
      getSummary: jest.fn(),
      getTransactionHistory: jest.fn(),
      reserve: jest.fn(),
      cancel: jest.fn(),
    };

    controller = new ReservationController(
      reservationService as unknown as ReservationService,
    );
  });

  it('delegates summary to reservation service', async () => {
    reservationService.getSummary.mockResolvedValue({
      totalSeats: 100,
      reserve: 80,
      cancel: 20,
    });

    const result = await controller.summary();

    expect(reservationService.getSummary).toHaveBeenCalled();
    expect(result).toEqual({
      totalSeats: 100,
      reserve: 80,
      cancel: 20,
    });
  });

  it('delegates history to reservation service', async () => {
    const query = { page: 2, limit: 20 };
    reservationService.getTransactionHistory.mockResolvedValue({ data: [] });

    const result = await controller.history(query);

    expect(reservationService.getTransactionHistory).toHaveBeenCalledWith(
      query,
    );
    expect(result).toEqual({ data: [] });
  });

  it('delegates reserve to service with user id from request', async () => {
    reservationService.reserve.mockResolvedValue({ id: 1 });

    const result = await controller.reserve(
      { concertId: 7 },
      { user: { sub: 15 } },
    );

    expect(reservationService.reserve).toHaveBeenCalledWith(7, 15);
    expect(result).toEqual({ id: 1 });
  });

  it('throws unauthorized when reserve request has no user id', async () => {
    expect(() => controller.reserve({ concertId: 7 }, { user: {} })).toThrow(
      UnauthorizedException,
    );
  });

  it('delegates cancel to service with user id from request', async () => {
    reservationService.cancel.mockResolvedValue({ id: 3 });

    const result = await controller.cancel(3, { user: { sub: 22 } });

    expect(reservationService.cancel).toHaveBeenCalledWith(3, 22);
    expect(result).toEqual({ id: 3 });
  });

  it('throws unauthorized when cancel request has no user id', async () => {
    expect(() => controller.cancel(3, {})).toThrow(UnauthorizedException);
  });
});
